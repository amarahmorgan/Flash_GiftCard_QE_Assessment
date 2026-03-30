USE PracticalDB;

SELECT * FROM VoucherTransactions;

SELECT *
FROM VoucherTransactions
WHERE CustomerId = 'CUST987654';

UPDATE VoucherTransactions
SET Status = 'SUCCESSFUL'
WHERE CustomerId = 'CUST987654'
AND Status = 'PENDING';