@library @mock
Feature: Document chunk identity
  Scenario: Identical document text remains independent across documents
    Given I use the memory library
    Then identical text can be ingested as separate documents and safely re-ingested
