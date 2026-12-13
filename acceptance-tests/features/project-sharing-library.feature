@library @mock
Feature: Project sharing from the memory library
  Scenario: Grant and remove a teammate's access to shared context
    Given I have a private memory and an existing teammate account
    When I grant the teammate project access from the library
    Then sharing the memory allows the teammate to read it
    And making it private removes the teammate's access
    And I can remove the teammate from the project
