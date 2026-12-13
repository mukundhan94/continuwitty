@library @auth @users
Feature: Team account management
  Scenario: Administrators manage accounts from the Users screen
    Given I am signed in
    Then the Users screen controls account roles and live MCP access
