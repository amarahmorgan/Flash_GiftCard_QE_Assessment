-- Practical schema for voucher transactions.

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'PracticalDB')
BEGIN
    CREATE DATABASE PracticalDB;
END
GO

USE PracticalDB;
GO

IF OBJECT_ID('dbo.VoucherTransactions', 'U') IS NOT NULL
BEGIN
    DROP TABLE dbo.VoucherTransactions;
END
GO

CREATE TABLE dbo.VoucherTransactions (
    TransactionId INT IDENTITY(1,1) PRIMARY KEY,
    CustomerId NVARCHAR(50) NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    [Type] NVARCHAR(50) NOT NULL,
    [Status] NVARCHAR(20) NOT NULL DEFAULT 'PENDING',
    CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    ExternalReference UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID()
);
GO
