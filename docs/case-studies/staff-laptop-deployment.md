# Deploying Windows laptops for staff

## Project Summary
I deployed staff laptops at FUTA with Windows Autopilot and Microsoft Intune. This example shows how I would check a device before handing it to a staff member.

## Work Context
Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office. I set up Windows laptops for staff at the Centre.

## Setting up a laptop
I used Windows Autopilot for the initial setup and Intune to manage each laptop. Before handover, I want to know whether the staff member can sign in and open the apps they need.

## Example check
I would confirm the laptop appears in Intune and ask the staff member to open a work application. If access failed, I would check the device and the account separately.

## A closer look
Suppose Windows setup finishes but the staff member cannot open a work application. I would check whether the device completed enrolment, whether the user can sign in and whether the application is available to that account. Each answer points to a different next step.
