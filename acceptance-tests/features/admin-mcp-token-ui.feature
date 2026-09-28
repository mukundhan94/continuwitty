@admin-ui @mcp @auth @mock
Feature: Admin MCP token manager UI
  As an admin user
  I want to choose project access and optional tool restrictions when creating MCP tokens
  So token policies are easy to configure and verify from the UI

  Scenario: Admin creates an MCP token with project and tool restrictions
    Given I am signed in
    When I open the admin MCP token manager
    Then I should see MCP tool and project choices
    When I choose project and tool restrictions and create a new MCP token
    Then I should see the one-time MCP token value and a persisted token row

  Scenario: Non-admin users can manage personal tokens
    Given I am signed in
    And I create a viewer user for admin token UI checks
    When I sign out and sign in as the created viewer
    Then I can create and revoke my own personal MCP token
