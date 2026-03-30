const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const { execSync } = require('child_process');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = parseInt(process.env.PORT || '3001', 10);
const DB_INSTANCE = process.env.DB_INSTANCE || '';

function isWsl() {
  return process.platform === 'linux' && Boolean(process.env.WSL_DISTRO_NAME);
}

function getWslHostIp() {
  if (!isWsl()) return null;

  // In WSL2, the default gateway typically points to the Windows host.
  try {
    const routeOutput = execSync('ip route show default', { encoding: 'utf8' });
    const match = routeOutput.match(/default\s+via\s+([^\s]+)/);
    if (match && match[1]) {
      return match[1];
    }
  } catch {
    // Fall back to resolv.conf parsing below.
  }

  try {
    const resolvConf = fs.readFileSync('/etc/resolv.conf', 'utf8');
    const match = resolvConf.match(/^nameserver\s+([^\s]+)$/m);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function buildBaseDbConfig() {
  return {
    database: process.env.DB_NAME || 'PracticalDB',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'Password123',
    options: {
      encrypt: false,
      trustServerCertificate: true
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    },
    connectionTimeout: 15000,
    requestTimeout: 15000
  };
}

function getConnectionCandidates() {
  const base = buildBaseDbConfig();
  const dbServer = process.env.DB_SERVER || 'localhost';
  const dbPort = process.env.DB_PORT;
  const wslHostIp = getWslHostIp();
  const candidates = [];

  if (DB_INSTANCE) {
    candidates.push({
      ...base,
      server: dbServer,
      options: {
        ...base.options,
        instanceName: DB_INSTANCE
      }
    });
    return candidates;
  }

  if (dbPort) {
    candidates.push({
      ...base,
      server: dbServer,
      port: parseInt(dbPort, 10)
    });
    return candidates;
  }

  candidates.push({
    ...base,
    server: dbServer,
    port: 1433
  });

  if (dbServer === 'localhost') {
    candidates.push({
      ...base,
      server: '127.0.0.1',
      port: 1433
    });

    candidates.push({
      ...base,
      server: 'localhost',
      options: {
        ...base.options,
        instanceName: 'SQLEXPRESS'
      }
    });

    if (wslHostIp) {
      candidates.push({
        ...base,
        server: wslHostIp,
        port: 1433
      });
    }
  }

  return candidates;
}

function toServiceErrorMessage(err) {
  const msg = String(err && err.message ? err.message : err);
  if (msg.includes('Failed to connect') || msg.includes('Could not connect')) {
    return 'Database connection failed. Ensure SQL Server is running, TCP/IP is enabled, and DB_SERVER/DB_PORT or DB_INSTANCE is correct. If running API in WSL, try your WSL default gateway IP as DB_SERVER.';
  }
  return msg;
}

let pool;
async function getPool() {
  if (!pool) {
    const candidates = getConnectionCandidates();
    const errors = [];

    for (const candidate of candidates) {
      try {
        pool = await sql.connect(candidate);
        console.log(
          `Connected to SQL Server using ${candidate.server}${candidate.port ? `:${candidate.port}` : `\\${candidate.options.instanceName}`}`
        );
        break;
      } catch (err) {
        errors.push(`${candidate.server}${candidate.port ? `:${candidate.port}` : `\\${candidate.options.instanceName}`}: ${err.message}`);
      }
    }

    if (!pool) {
      throw new Error(`Failed to connect to SQL Server. Tried: ${errors.join(' | ')}`);
    }

    pool.on('error', () => {
      pool = null;
    });
  }
  return pool;
}

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Practical API',
      version: '1.0.0',
      description: 'Voucher purchase API for practical database integrity exercises.'
    },
    servers: [{ url: `http://localhost:${PORT}` }]
  },
  apis: ['./server.js']
};

const specs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API is running
 */
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'Practical API',
    status: 'running',
    endpoints: {
      health: '/health',
      docs: '/api-docs',
      purchase: '/api/v1/vouchers/purchase (POST)'
    }
  });
});

/**
 * @swagger
 * /api/v1/vouchers/purchase:
 *   post:
 *     summary: Create a voucher purchase transaction
 *     tags: [Vouchers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [customerId, Amount, Type]
 *             properties:
 *               customerId:
 *                 type: string
 *                 example: CUST987654
 *               Amount:
 *                 type: number
 *                 example: 50
 *               Type:
 *                 type: string
 *                 example: GiftCard
 *     responses:
 *       201:
 *         description: Transaction created with PENDING status
 *       400:
 *         description: Validation error
 *       500:
 *         description: Service error
 */
app.post('/api/v1/vouchers/purchase', async (req, res) => {
  const traceId = uuidv4();

  try {
    const { customerId, Amount, Type } = req.body;

    if (!customerId || Amount === undefined || !Type) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'customerId, Amount, and Type are required.',
        traceId
      });
    }

    const numericAmount = Number(Amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Amount must be a positive number.',
        traceId
      });
    }

    const db = await getPool();
    const result = await db
      .request()
      .input('CustomerId', sql.NVarChar(50), customerId)
      .input('Amount', sql.Decimal(10, 2), numericAmount)
      .input('Type', sql.NVarChar(50), Type)
      .query(`
        INSERT INTO VoucherTransactions (CustomerId, Amount, [Type], [Status])
        OUTPUT
          INSERTED.TransactionId,
          INSERTED.CustomerId,
          INSERTED.Amount,
          INSERTED.[Type],
          INSERTED.[Status],
          INSERTED.CreatedAt,
          INSERTED.ExternalReference
        VALUES (@CustomerId, @Amount, @Type, 'PENDING')
      `);

    const row = result.recordset[0];

    return res.status(201).json({
      transactionId: row.TransactionId,
      customerId: row.CustomerId,
      Amount: Number(row.Amount),
      Type: row.Type,
      Status: row.Status,
      createdAt: row.CreatedAt,
      externalReference: row.ExternalReference,
      traceId
    });
  } catch (err) {
    console.error(`[${traceId}] Voucher purchase error:`, err.message);
    return res.status(500).json({
      error: 'Service Error',
      message: toServiceErrorMessage(err),
      traceId
    });
  }
});

app.get('/api/v1/vouchers/purchase', (_req, res) => {
  return res.status(405).json({
    error: 'Method Not Allowed',
    message: 'Use POST /api/v1/vouchers/purchase with a JSON body.',
    allowedMethods: ['POST']
  });
});

app.listen(PORT, () => {
  console.log(`Practical API is running on http://localhost:${PORT}`);
  console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});
