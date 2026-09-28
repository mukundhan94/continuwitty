@library @auth
Feature: Hosted user onboarding
  Scenario: Users can discover setup from their dashboard
    Given I am signed in
    Then I can follow the dashboard to create and verify an agent credential

  Scenario: Users can install the Claude Code skill without issuing another token
    Given I am signed in
    Then I can download the Claude Code skill without creating a credential
