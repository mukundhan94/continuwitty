@library @mock
Feature: Memory-first workspace
  Scenario: Save and find context without sessions
    Given I use the memory library
    When I save a private memory without a session
    Then I can read and search that memory
    And session controls stay hidden

  Scenario: Narrow-screen navigation and theme
    Given I use the memory library
    When I open the library on a narrow screen
    Then the library fits the screen in both themes

  Scenario: Edit, archive, and restore a memory
    Given I use the memory library
    When I save a private memory without a session
    And I edit and archive that memory
    Then I can restore it from archived memories
