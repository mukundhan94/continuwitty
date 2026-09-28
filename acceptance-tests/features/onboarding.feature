@library @auth
Feature: Hosted user onboarding
  Scenario: Users can discover setup from their dashboard
    Given I am signed in
    Then I can follow the dashboard to create and verify an agent credential
