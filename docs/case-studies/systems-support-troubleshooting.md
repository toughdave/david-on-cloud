# When a compliant Mac keeps asking for sign-in

## Project Summary
At FUTA, Macs kept asking users to sign in even though Intune showed the devices as compliant. I helped restore access to Outlook and Teams.

## Work Context
During my final two years at FUTA’s Centre for Continuing Education (2021–2023), I administered Microsoft Intune for Macs. After a policy change, some Macs appeared compliant in Intune while the sign-in check still treated them as unregistered.

## Restoring access
I deployed the Microsoft Enterprise SSO plug-in through Intune and helped affected users re-register their Macs in Company Portal.

## What I verified
I checked that Microsoft Entra ID recognised the devices and that the sign-in policy passed. Users could open Outlook and Teams without another prompt.

## A closer look
A compliance check and a sign-in check answer different questions. Seeing a compliant device in Intune gave me one piece of the picture. I also needed to see whether the sign-in request carried a recognised device identity.
