-- Run this script in master database first (if needed).
-- It ensures SQL authentication is enabled for local testing.

EXEC xp_instance_regwrite
    N'HKEY_LOCAL_MACHINE',
    N'Software\Microsoft\MSSQLServer\MSSQLServer',
    N'LoginMode',
    REG_DWORD,
    2;

ALTER LOGIN [sa] ENABLE;
ALTER LOGIN [sa] WITH PASSWORD = 'Password123';

PRINT 'SQL authentication configured. Restart SQL Server service if required.';
