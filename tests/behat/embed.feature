@filter @filter_logiclab
Feature: Render embedded LogicLab digital and DC circuits on a page
  As a teacher
  In order to provide interactive circuit labs inside course content
  I need the LogicLab filter to turn embedded blocks into live simulators

  Background:
    Given the following "courses" exist:
      | fullname | shortname |
      | Course 1 | C1        |
    And the following "activities" exist:
      | activity | name        | course | idnumber | content                                                                               |
      | page     | Digital lab | C1     | page1    | <div class="logiclab-embed" data-logiclab="1" data-preset="p07_half_adder"></div>     |
      | page     | DC lab      | C1     | page2    | <div class="logiclab-embed" data-logiclab="1" data-preset="p34_dc_ohms_law"></div>    |
    And the "logiclab" filter is "on"

  @javascript
  Scenario: A digital LogicLab preset renders on a page
    When I am on the "page1" "page activity" page logged in as admin
    Then ".logiclab-workspace" "css_element" should exist
    And ".logiclab-svg" "css_element" should exist

  @javascript
  Scenario: A LogicLab DC mode preset renders on a page
    When I am on the "page2" "page activity" page logged in as admin
    Then ".logiclab-workspace" "css_element" should exist
    And ".logiclab-svg" "css_element" should exist
