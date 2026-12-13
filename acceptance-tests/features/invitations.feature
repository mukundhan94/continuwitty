@library @auth
Feature: New teammate invitations
  Scenario: An administrator invites a teammate who connects using a personal token
    Given I am signed in
    When I create a single-use teammate invitation
    Then the teammate can accept once and connect with their own MCP token
    And I can revoke a pending invitation
