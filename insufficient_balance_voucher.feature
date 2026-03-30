Feature: Gift Card Purchase Validation

  Scenario: User cannot purchase Amazon gift card due to insufficient balance
    Given the user is on the payment page
    And the user enters Customer ID "CUST987654"
    And the user selects vendor "Amazon"
    And the user has insufficient wallet balance
    When the user clicks the "Process Sale" button
    Then the transaction should be declined
    And an "Insufficient balance" error message should be displayed