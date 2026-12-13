@library @mock
Feature: Context handoff
  Scenario: Review and download selected memories and documents
    Given I use the memory library
    And a handoff project has memories and a document
    When I compose a handoff with selected context
    Then the handoff download contains exactly the reviewed context
