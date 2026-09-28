@library @auth @mcp
Feature: Personal MCP credentials on a shared server
  Scenario: Personal tokens retain their owner's access boundaries
    Given I am signed in
    Then personal MCP credentials enforce ownership, membership, scope and account status
