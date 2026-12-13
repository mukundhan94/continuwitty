@library @mock
Feature: Document library
  Scenario: Save, open, and search a private document
    Given I use the memory library
    When I add a reference document from pasted text
    Then I can read its full indexed text and find a passage

  Scenario: Document visibility is bounded to the actual project
    Given document access fixtures exist in separate projects
    Then an unrelated project member cannot list or open the document
    And an active member can read only the project-shared document
    And revoking membership removes document access
