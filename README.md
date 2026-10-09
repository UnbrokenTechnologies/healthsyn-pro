# HealthFlow Hub

Build a complete, production-ready, enterprise-grade Healthcare Billing, Booking, Payment, Invoice & Report Delivery Management System as a responsive Progressive Web App (PWA).

The system will be used by healthcare organizations having multiple branches, and each branch may have multiple billing/reception counters.

The application must support:

Online operation

Offline operation

Automatic offline-to-online synchronization

Multi-branch management

Multiple counters per branch

Department-based employee access

Admin panel

Employee panel

Patient management

Appointment/booking management

Billing

Payments

Invoice generation

Refunds

Due collection

Counter opening/closing

Counter-wise accounting

Branch-wise accounting

Patient diagnostic report delivery tracking

Audit logs

Reports and analytics

Role-based permissions

Printable documents

Mobile/tablet/desktop responsive interface

Do not build this as a simple demo.

Build this as a polished, scalable healthcare SaaS-style application with real database integration, strong permissions, reusable components, proper loading/error/empty states, validation, auditability, and a corporate premium UI.

1. TECHNOLOGY STACK

Use:

React
TypeScript
Vite
Tailwind CSS
shadcn/ui
TanStack Query
React Hook Form
Zod validation
Supabase PostgreSQL
Supabase Authentication
Supabase Storage
Supabase Row Level Security
Supabase Edge Functions where server-side logic is required
PWA Service Worker
IndexedDB for offline data
Local persistent sync queue
date-fns
Recharts for analytics
Lucide React icons

Use strict TypeScript.

Create modular components and reusable hooks.

Do not hard-code business data.

All configurable information should come from database tables.

2. APPLICATION TYPE

Create a healthcare management web application primarily for:

Diagnostic Centres
Pathology Labs
Clinics
Healthcare Chains
Imaging Centres
Medical Testing Centres

Architecture should support future expansion into:

Pharmacy
Doctor Consultation
Hospital Billing
Insurance
Home Collection
Corporate Health Checkups

3. MULTI-BRANCH ARCHITECTURE

The organization can operate unlimited branches.

Example:

Main Branch – Kolkata
Branch 2 – Howrah
Branch 3 – Barasat

Every branch must have its own:

Branch code
Branch name
Address
Phone
Email
GST details
Registration details
Invoice prefix
Timezone
Currency
Status
Working hours
Departments
Counters
Employees
Bookings
Patients
Invoices
Payments
Expenses
Reports
Inventory reference if added later

Create a branches table.

Suggested fields:

id
branch_code
branch_name
legal_name
address
city
state
pincode
country
phone
alternate_phone
email
gst_number
registration_number
invoice_prefix
currency
timezone
opening_time
closing_time
logo_url
status
created_at
updated_at

An Admin can view all branches.

Branch-level users can only see authorized branches.

4. MULTIPLE BILLING COUNTERS PER BRANCH

A branch may contain multiple counters.

Example:

Branch Kolkata

Counter 1 – Reception
Counter 2 – Billing
Counter 3 – Emergency
Counter 4 – Collection Desk

Create billing_counters.

Fields:

id
branch_id
counter_code
counter_name
counter_type
description
status
created_at
updated_at

Each financial transaction must record:

branch_id
counter_id
employee_id
counter_session_id

No billing transaction should exist without knowing from which counter/session it was processed.

5. COUNTER OPENING / CLOSING SYSTEM

This is a critical module.

An employee must open a counter before performing cash-related billing operations.

Create counter_sessions.

Fields:

id
branch_id
counter_id
employee_id
opened_at
opening_cash
closed_at
closing_cash_entered
system_expected_cash
cash_difference
online_collection
card_collection
UPI_collection
bank_collection
other_collection
refund_amount
expense_amount
total_collection
closing_note
status
approved_by
approved_at
created_at

Status:

open
closed
verified
discrepancy

When employee clicks:

OPEN COUNTER

show:

Counter
Opening Cash Amount
Opening Note

Record exact date and time.

After opening, show on dashboard:

Counter Open Since 09:46 AM
Opening Balance ₹5,000

When closing:

Employee enters physical cash available.

System calculates:

Opening Cash

Cash Received

Cash Refund

Cash Expenses
= Expected Closing Cash

Then compare:

Expected Cash vs Physical Cash

Calculate:

Shortage
Excess
Balanced

Example:

Opening Cash: ₹5,000
Cash Collection: ₹27,000
Cash Refund: ₹2,000
Expected Cash: ₹30,000
Physical Cash: ₹29,800
Difference: -₹200

Require closing remarks when difference is not zero.

Admin/Manager must be able to review counter discrepancy.

Once counter is closed, user cannot create another cash billing transaction under that session.

They must start a new session.

6. COUNTER-WISE ACCOUNTING

Every counter should maintain completely separate accounting.

Admin Dashboard should show:

Counter 1 Collection
Counter 2 Collection
Counter 3 Collection

Example:

Counter 1

Cash ₹40,000
UPI ₹25,000
Card ₹10,000
Total ₹75,000

Counter 2

Cash ₹30,000
UPI ₹20,000
Total ₹50,000

Branch total:

₹1,25,000

Support reports by:

Date
Date range
Branch
Counter
Employee
Department
Payment mode
Service type

7. AUTHENTICATION

Use Supabase Authentication.

Login should support:

Employee Code + Password

or

Email + Password

Admin can enable/disable login methods from settings.

Include:

Login
Forgot Password
Reset Password
Change Password
Logout
Session timeout
Inactive account blocking
Failed-login audit

Optional future-ready:

OTP login
Two-factor authentication

8. ROLE & PERMISSION SYSTEM

Do not rely only on hardcoded role names.

Create:

roles
permissions
role_permissions
employee_roles

Possible roles:

Super Admin
Admin
Branch Admin
Accountant
Branch Manager
Receptionist
Billing Executive
Lab Technician
Pathologist
Radiologist
Report Delivery Executive
Cashier
Back Office
Doctor
Collection Executive

Permissions must be module + action based.

Example:

patient.view
patient.create
patient.edit

booking.view
booking.create
booking.cancel
booking.reschedule

billing.create
billing.edit
billing.cancel

payment.collect
payment.refund

invoice.print

report.upload
report.deliver

counter.open
counter.close
counter.verify

analytics.view

settings.manage

employee.manage

Admin should be able to create custom roles.

9. DEPARTMENT BASED ACCESS

Create departments.

Examples:

Reception
Billing
Accounts
Pathology
Radiology
Cardiology
Administration
Report Delivery
Home Collection

Each employee should contain:

employee_code
full_name
phone
email
branch_id
department_id
designation
role
joining_date
status

An employee must see only the modules their department/role permits.

Example:

Reception:
Patients
Bookings
Registration
Appointment status

Billing:
Patients
Bookings
Billing
Payments
Invoices

Lab Technician:
Sample Collection
Pending Tests
Test Status

Report Delivery:
Ready Reports
Delivered Reports

Accounts:
Collections
Expenses
Refunds
Counter Reconciliation
Reports

Admin:
Everything

10. MULTI-BRANCH EMPLOYEE ACCESS

Some users may have access to one branch.

Others may have access to multiple branches.

Create:

employee_branch_access

Fields:

employee_id
branch_id
is_primary
access_level

When a multi-branch employee logs in, provide branch selector.

Example:

Currently Working:
Kolkata Branch

Allow switch to authorized branches only.

11. PATIENT MANAGEMENT

Create a centralized patient database.

Create unique patient ID automatically.

Example:

PAT-260900001

Patient profile fields:

Patient ID
Patient Name
Date of Birth
Age
Gender
Mobile
Alternate Mobile
Email
Address
City
State
Pincode
Blood Group
Emergency Contact
Emergency Contact Name
Relation
Referral Doctor
Patient Type
Notes
Created Branch
Created By
Created Date

Patient Type:

Regular
Corporate
Insurance
Government Scheme
VIP

Search patients using:

Patient ID
Name
Phone
Email

Avoid duplicate patients.

If same mobile number exists, show possible duplicate warning.

Admin must be able to configure whether duplicate phone numbers are permitted.

12. PATIENT PROFILE

Patient profile page should show:

Basic Information

Booking History

Billing History

Payment History

Outstanding Due

Refund History

Diagnostic Reports

Report Delivery History

Appointments

Documents

Activity Timeline

Notes

Referral Information

Show total:

Lifetime Billing
Paid
Due
Refunded

13. SERVICE / TEST MASTER

Admin can create healthcare services.

Examples:

CBC
Lipid Profile
Blood Sugar
X-Ray
CT Scan
MRI
Ultrasound
ECG
Doctor Consultation

Create:

service_categories
services

Service fields:

Service Code
Service Name
Category
Department
Branch Availability
MRP
Selling Price
Tax Rate
Sample Required
Sample Type
Turnaround Time
Report Required
Home Collection Available
Active Status

Allow branch-specific pricing.

Create:

branch_service_prices

Fields:

branch_id
service_id
mrp
selling_price
discount_limit
status

14. PACKAGE MANAGEMENT

Support healthcare packages.

Example:

Full Body Checkup

Contains:

CBC
Lipid Profile
Liver Function Test
Kidney Function Test
Blood Sugar

Package should have:

Package Code
Package Name
Included Services
MRP
Package Price
Branch Availability
Validity
Status

15. BOOKING / APPOINTMENT MANAGEMENT

Create online and offline bookings.

Booking can be created:

Online by patient/customer-facing system in future
By Receptionist
By Admin
By Call Centre
By Employee
By Branch

Generate unique booking number.

Example:

BKG-KOL-260922-0001

Booking fields:

booking_number
patient_id
branch_id
department_id
booking_date
appointment_date
appointment_time
booking_source
booking_type
referred_by
doctor_id
corporate_id
status
remarks
created_by
created_at

Booking statuses:

Booked
Confirmed
Checked In
Waiting
In Progress
Completed
Cancelled
No Show
Rescheduled

Booking types:

Walk-in
Appointment
Home Collection
Corporate
Emergency

16. BOOKING SERVICES

Create booking_items.

Each booking may contain several tests/services.

Fields:

booking_id
service_id
quantity
unit_price
discount
tax
net_amount
status

17. PATIENT CHECK-IN

On patient arrival:

Receptionist searches booking.

Click:

CHECK IN

Record:

check_in_time
counter
employee

Generate token if token system enabled.

Example:

Token B-021

Display:

Waiting Since
Department
Assigned Service
Status

18. BILLING SYSTEM

Create professional healthcare billing.

From booking, click:

CREATE BILL

Allow adding/removing services.

Billing screen should include:

Patient
Booking
Services
Quantity
MRP
Discount
Tax
Subtotal
Discount Total
Tax Total
Net Payable
Already Paid
Due
Payment Method

Generate invoice number automatically.

Example:

KOL/INV/2026/000034

Invoice numbers should support branch-specific numbering configuration.

19. DISCOUNT SYSTEM

Discount types:

Percentage
Fixed Amount

Discount can be:

Per Item
Whole Invoice

Create discount approval limits.

Example:

Billing Executive: maximum 5%

Manager: maximum 15%

Admin: unlimited

If employee tries discount above allowed limit:

Request manager approval.

Record:

discount_requested_by
discount_approved_by
discount_reason
approval_time

20. TAX / GST

Admin can configure:

GST Enabled / Disabled

Service-wise tax rate.

Invoice must calculate tax properly.

Store:

taxable_amount
cgst
sgst
igst
total_tax

Allow healthcare services that are tax exempt.

21. PAYMENT MANAGEMENT

Support:

Cash
UPI
Debit Card
Credit Card
Bank Transfer
Cheque
Wallet
Insurance
Corporate Credit
Mixed Payment

Allow split payment.

Example:

Invoice ₹10,000

Cash ₹3,000
UPI ₹5,000
Card ₹2,000

Create payments table.

Store:

payment_number
invoice_id
patient_id
branch_id
counter_id
counter_session_id
employee_id
amount
payment_mode
transaction_reference
bank_reference
received_at
status
remarks

22. PARTIAL PAYMENT / DUE

Allow:

Full Payment
Partial Payment
Pay Later

Example:

Invoice: ₹10,000
Paid: ₹6,000
Due: ₹4,000

Patient profile should clearly display outstanding due.

Allow later due collection.

Each due payment should generate receipt.

Keep entire payment timeline.

23. REFUND MANAGEMENT

Support full/partial refund.

Refund fields:

invoice_id
payment_id
refund_amount
refund_mode
reason
requested_by
approved_by
processed_by
processed_at

Require configurable approval before refund.

Do not delete original payment.

Maintain complete audit trail.

24. INVOICE

Create premium healthcare invoice layout.

Include:

Organization Logo
Organization Name
Branch Name
Branch Address
GST/Registration Details
Invoice Number
Date & Time
Patient ID
Patient Name
Age/Gender
Mobile
Booking Number
Referral Doctor
Services
MRP
Discount
Tax
Amount
Paid
Due
Payment Mode
Cashier Name
Counter Name
QR code where applicable

Buttons:

Print Invoice
Download PDF
Email Invoice
WhatsApp Invoice – future-ready
Reprint

Track invoice prints.

Show:

Original Print
Duplicate Copy

Store who reprinted invoice and date/time.

25. RECEIPTS

Generate payment receipt separately from invoice.

Example:

Receipt No: RCP-KOL-00025

Show:

Amount Received
Payment Mode
Invoice
Patient
Collected By
Counter
Date & Time

26. DIAGNOSTIC WORKFLOW

For services requiring reports, support statuses:

Registered
Sample Pending
Sample Collected
Processing
Under Review
Report Ready
Report Approved
Delivered

Every status change must record:

Date
Time
Employee
Branch
Remarks

27. SAMPLE COLLECTION

Create sample collection module.

Fields:

sample_id
booking_id
booking_item_id
patient_id
sample_type
barcode
collection_time
collected_by
branch_id
status
remarks

Generate barcode-ready sample ID.

Example:

SMP-260922-0005

28. REPORT MANAGEMENT

Upload diagnostic report.

Support PDF/image reports.

Store in Supabase Storage.

Fields:

report_number
patient_id
booking_id
service_id
file_url
report_date
prepared_by
reviewed_by
approved_by
approved_at
status
version

Support report versioning.

Never permanently overwrite an old report.

Keep revision history.

29. REPORT DELIVERY TRACKING

This is a major required feature.

System must track exactly when a patient report was delivered and to whom.

When employee clicks:

DELIVER REPORT

Open a verification modal.

Fields:

Report Number
Patient
Delivery Date
Delivery Time
Delivery Method

Delivery Method:

Physical Copy
Email
WhatsApp
Patient Portal
Courier
Other

Ask:

WHO IS COLLECTING THE REPORT?

Options:

Patient Himself/Herself
Another Person

If Patient Himself/Herself:

Record:

received_by_type = patient

Optionally record:

patient confirmation
signature
OTP verification

If Another Person:

Require:

Receiver Full Name
Relationship with Patient
Receiver Mobile Number
Identification Type
Identification Number – optional/configurable
Reason / Note

Examples:

Father
Mother
Husband
Wife
Son
Daughter
Brother
Sister
Relative
Friend
Authorized Person

Record:

Delivered By Employee
Branch
Counter
Exact Date
Exact Time

Create report_delivery_logs.

Fields:

id
report_id
patient_id
booking_id
branch_id
counter_id
delivered_by
delivery_method
received_by_type
receiver_name
receiver_relation
receiver_phone
receiver_id_type
receiver_id_number
delivery_date
delivery_time
delivered_at
signature_url
otp_verified
remarks
created_at

Once delivered, report page must display:

Delivered

22 Sep 2026 • 05:36 PM

Collected By:
Rahul Das

Relationship:
Brother

Delivered By:
EMP004 – Amit

Branch:
Kolkata Main Branch

Never allow silent modification of delivery data.

Corrections must generate audit history.

30. REPORT DELIVERY RECEIPT

Provide optional acknowledgement receipt.

Receipt should contain:

Patient
Report Number
Booking Number
Services
Receiver
Relationship
Phone
Delivery Date/Time
Delivered By
Branch

Signature fields:

Receiver Signature

Employee Signature

Allow:

Print
PDF download

31. HOME COLLECTION

Support future-ready home collection workflow.

Fields:

Patient
Address
Date
Time Slot
Assigned Phlebotomist
Services
Collection Charge
Status

Statuses:

Assigned
On The Way
Reached
Sample Collected
Completed
Cancelled

32. DOCTOR / REFERRAL MANAGEMENT

Maintain doctor/referral source master.

Fields:

Doctor Code
Doctor Name
Specialization
Phone
Email
Clinic/Hospital
Address
Referral Type
Commission Configuration
Status

Track bookings/revenue by referral doctor.

33. CORPORATE CLIENT MANAGEMENT

Future-ready B2B billing.

Create corporate clients.

Fields:

Company Name
Contact Person
Phone
Email
GST
Billing Address
Credit Limit
Payment Terms
Discount Agreement
Status

Patients may be linked with corporate accounts.

Support corporate credit billing.

34. EXPENSE MANAGEMENT

Allow branch/counter expenses.

Examples:

Courier
Tea
Stationery
Petty Cash
Transportation

Fields:

expense_number
branch_id
counter_id
counter_session_id
category
amount
payment_mode
description
expense_date
employee_id
approved_by

Cash expenses should affect expected counter closing cash.

35. CASH TRANSFER

Support transfer from counter to main cash office.

Example:

Counter collected ₹80,000.

At 2 PM employee transfers ₹50,000 to Accounts.

Record:

source_counter
destination
amount
transferred_by
received_by
date/time
reference

Counter expected cash must reduce accordingly.

36. COUNTER DASHBOARD

Employee counter dashboard should display:

Counter Status

OPEN / CLOSED

Opened At

Opening Cash

Today's Bills

Patients Served

Cash Collection

UPI Collection

Card Collection

Other Collection

Refund

Expenses

Cash Transfer

Expected Cash

Pending Due

Quick actions:

New Booking
New Patient
New Bill
Collect Due
Refund
Print Invoice
Report Delivery
Close Counter

37. EMPLOYEE DASHBOARD

Dashboard content depends on employee role/department.

Reception example:

Today's Appointments
Waiting Patients
Checked-In Patients
Upcoming Bookings
New Patient
Quick Booking

Billing example:

Today's Bills
Collection
Due
Refund
Counter Summary

Lab example:

Samples Pending
Samples Collected
Tests Processing
Reports Pending

Report Delivery:

Reports Ready
Reports Delivered Today
Pending Pickup

Accounts:

Branch Collection
Counter Status
Cash Difference
Due Collection
Refunds
Expenses

38. ADMIN DASHBOARD

Create corporate executive dashboard.

Cards:

Today's Revenue
Yesterday Revenue
Monthly Revenue
Today's Bookings
Patients Today
Invoices Today
Amount Collected
Outstanding Due
Refunds
Expenses
Net Collection

Show branch comparison.

Graph:

Revenue Trend

Graph:

Payment Method Breakdown

Graph:

Bookings by Department

Graph:

Patient Volume

Show:

Currently Open Counters

Example:

Kolkata
Counter 1
Open since 08:55 AM
Employee: Rahul

Counter 2
Open since 09:12 AM
Employee: Pritam

Show:

Counter discrepancies requiring approval.

Show:

Reports Pending Delivery

Show:

Pending Payments

39. REPORTS & ANALYTICS

Create reporting system with date range filters.

Reports:

Daily Collection Report
Branch Collection Report
Counter Collection Report
Employee Collection Report
Department Revenue Report
Service Revenue Report
Payment Mode Report
Booking Report
Patient Report
Discount Report
Refund Report
Due Report
Due Collection Report
Expense Report
Counter Session Report
Counter Difference Report
Report Delivery Report
Referral Doctor Report
Corporate Billing Report
Tax Report

Filters:

Today
Yesterday
This Week
This Month
Last Month
Custom Date

Additional:

Branch
Counter
Employee
Department
Service
Payment Mode

Export:

PDF
Excel/CSV
Print

40. COUNTER RECONCILIATION REPORT

For every closed counter show:

Branch

Counter

Employee

Opening Time

Closing Time

Opening Cash

Gross Collection

Cash

UPI

Card

Bank

Others

Refund

Expenses

Cash Transfer

Expected Physical Cash

Actual Physical Cash

Difference

Closing Remarks

Approved By

Approval Time

41. OFFLINE MODE

This is extremely important.

Application must function when internet connection is lost.

Convert application to installable PWA.

Use:

Service Worker
IndexedDB
Offline data cache
Local transaction queue
Background synchronization

Display connection indicator globally:

Online

Offline Mode

Syncing

Sync Failed

When offline, authorized users must still be able to perform essential operations using locally available data.

Allow offline:

Existing patient search from cached data
Patient registration
Booking creation
Basic billing
Cash payment
Invoice generation
Receipt generation
Counter transactions
Report delivery logging where report data is locally available

Save offline transactions inside local IndexedDB queue.

Every offline record must contain:

local_uuid
created_at_local
created_by
device_id
branch_id
counter_id
sync_status

sync_status:

pending
syncing
synced
failed
conflict

42. OFFLINE TEMPORARY IDs

Never depend on server-generated database IDs while offline.

Use UUID identifiers client-side.

Example:

offline_booking_uuid

When synchronization happens, map local UUID to server record.

Do not create duplicate bookings/payments after reconnecting.

Use idempotency keys.

43. OFFLINE INVOICE NUMBER STRATEGY

Avoid duplicate invoice numbers from multiple offline counters.

Each counter must have a unique invoice prefix/range.

Example:

KOL-C01-2026-000001

KOL-C02-2026-000001

This allows Counter 1 and Counter 2 to issue offline invoices safely.

Alternatively maintain reserved server-issued sequence blocks per counter.

Design the architecture for safe offline invoice numbering.

44. AUTO SYNC

When internet comes back:

Detect online connection.

Automatically synchronize pending data.

Sync order should respect dependencies.

Example:

Patient

then Booking

then Invoice

then Payment

then Report Delivery

After successful sync:

mark record synced.

Show:

12 records synced successfully.

If error:

show Sync Centre.

Allow:

Retry

Inspect Error

Resolve Conflict

45. CONFLICT MANAGEMENT

Possible conflict:

Patient edited offline at one counter while another counter edited same patient online.

Use:

updated_at
record_version

Conflict options:

Use Server Version

Use Local Version

Merge

Only employees with permission should resolve sensitive conflicts.

Financial records should generally be append-only and must not be blindly overwritten.

46. OFFLINE CASH PAYMENT SAFETY

Offline billing must support cash payments.

For online payment methods like UPI/Card:

Do not mark payment successful without gateway/server confirmation.

Offline mode may record payment as:

Pending Verification

When internet returns, verify before final confirmation.

Cash transactions may be marked collected immediately.

47. SYNC CENTER

Create dedicated page:

Offline Sync Centre

Display:

Pending Transactions
Synced
Failed
Conflicts

Example:

Patient Registration – Pending

Booking #TEMP-455 – Pending

Invoice #KOL-C01-0024 – Synced

Payment ₹5000 – Failed

Buttons:

Sync Now
Retry Failed
Resolve Conflict

48. DEVICE MANAGEMENT

Maintain device registration.

Create registered_devices.

Fields:

device_id
branch_id
counter_id
device_name
device_type
browser
registered_by
registered_at
last_sync_at
status

Admin can deactivate a device.

This prevents unauthorized offline installations.

49. AUDIT LOG

Create immutable audit log.

Log important operations:

Login
Logout
Patient Create
Patient Edit
Booking Create
Booking Cancel
Invoice Create
Invoice Edit
Invoice Cancel
Payment
Refund
Discount Approval
Counter Open
Counter Close
Counter Reconciliation
Report Upload
Report Approval
Report Delivery
User Permission Change
Branch Change
Settings Change

Fields:

user_id
employee_id
branch_id
counter_id
action
module
record_type
record_id
old_values JSONB
new_values JSONB
ip_address
device_id
created_at

Audit logs should not be editable by normal users.

50. NOTIFICATIONS

Create internal notifications.

Examples:

New Booking

Refund Approval Required

Discount Approval Required

Counter Difference Found

Report Ready

Report Delivery Pending

Payment Due

Offline Sync Failed

Show notification bell.

Support unread count.

51. ACTIVITY TIMELINE

Use timeline components extensively.

Patient timeline example:

09:10 AM
Patient registered

09:15 AM
Booking created

09:28 AM
Patient checked in

09:35 AM
Invoice generated

09:36 AM
₹2,500 payment received

10:01 AM
Sample collected

02:42 PM
Report approved

05:30 PM
Report delivered to patient's brother

52. GLOBAL SEARCH

Header search should allow searching:

Patient ID
Patient Name
Phone
Booking Number
Invoice Number
Receipt Number
Report Number

Use fast debounced search.

53. SETTINGS

Create comprehensive Admin Settings.

Sections:

Organization Settings

Branch Settings

Counter Settings

Department Settings

Employee Settings

Role & Permission Settings

Service Settings

Tax Settings

Invoice Settings

Payment Settings

Discount Settings

Booking Settings

Patient Settings

Report Settings

Offline Settings

Printer Settings

Notification Settings

Security Settings

Backup Settings

Audit Settings

54. ORGANIZATION SETTINGS

Admin can configure:

Organization Name
Legal Name
Logo
Address
Phone
Email
Website
GST Number
Registration Number
Currency
Default Timezone
Invoice Footer
Terms & Conditions

Changes should immediately reflect on invoice/receipt.

55. PRINT SETTINGS

Support:

A4 Printer

A5 Printer

80mm Thermal Printer

58mm Thermal Printer

Invoice design should automatically adapt.

Allow admin to choose branch/counter default printer format.

56. DATABASE ARCHITECTURE

Create properly normalized Supabase tables approximately covering:

organizations

branches

departments

billing_counters

counter_sessions

roles

permissions

role_permissions

employees

employee_roles

employee_branch_access

registered_devices

patients

patient_contacts

patient_documents

service_categories

services

branch_service_prices

packages

package_services

doctors

corporate_clients

bookings

booking_items

patient_checkins

invoices

invoice_items

payments

payment_allocations

refunds

discount_approvals

expenses

cash_transfers

samples

diagnostic_reports

report_versions

report_delivery_logs

notifications

audit_logs

sync_logs

system_settings

Create appropriate:

Primary keys

Foreign keys

Unique constraints

Indexes

Check constraints

Timestamps

Soft-delete fields where appropriate

created_by

updated_by

branch_id

57. IMPORTANT DATABASE RULES

Financial data must never be hard deleted.

Invoice/payment/refund records must use:

active

cancelled

void

refunded

statuses.

Patient data may use soft delete.

Never delete audit logs.

Never overwrite report delivery history.

Every monetary amount should use PostgreSQL numeric, not floating point.

Store timestamps as timestamptz.

58. RLS SECURITY

Enable Row Level Security on sensitive tables.

Policies must enforce:

User must be authenticated.

User can access only permitted branches.

User can access only permitted modules/actions.

Department restrictions must apply.

Normal employees cannot read all organization financial data.

Only authorized roles can:

Refund

Approve Discount

Close Counter for another employee

Modify Settings

Access Audit Logs

Manage Employees

View Cross-Branch Reports

Never rely only on hidden frontend buttons for security.

Enforce security in database/server logic.

59. EDGE FUNCTIONS / SERVER ACTIONS

Use Supabase Edge Functions for sensitive processes such as:

Invoice number generation

Receipt number generation

Counter opening

Counter closing

Payment confirmation

Refund processing

Discount approval

Report delivery confirmation

Critical offline sync

PDF invoice generation if required

Notification dispatch

Never trust monetary totals calculated only by frontend.

Recalculate critical invoice/payment totals on server.

60. DESIGN SYSTEM

Use a premium corporate healthcare design.

Visual style:

Modern

Clean

Professional

Calm

Enterprise

Healthcare SaaS

Avoid cartoon-like styling.

Avoid excessive gradients.

Avoid oversized empty cards.

Use white/light surfaces with subtle borders and shadows.

Suggested primary visual direction:

Deep Navy

Healthcare Blue

Teal Accent

Soft Neutral Background

Success Green

Warning Amber

Danger Red

Use colors consistently through design tokens.

61. SIDEBAR

Desktop sidebar:

Logo

Dashboard

Patients

Bookings

Billing

Payments

Reports

Diagnostics

Report Delivery

Counters

Accounts

Analytics

Employees

Branches

Settings

Collapse sidebar option.

Only show items user has permission to access.

62. TOP NAVBAR

Show:

Sidebar Toggle

Current Branch Selector

Current Counter

Global Search

Offline/Online Indicator

Sync Status

Notification Bell

User Profile

Example:

Kolkata Main Branch

Counter 02

Online

63. MOBILE NAVIGATION

Must work perfectly on mobile.

Use:

Responsive drawer

Bottom navigation for most-used operations

Large touch targets

Sticky important actions

Responsive tables converted into cards where necessary.

Billing page should remain usable on 360px screen.

64. RESPONSIVE BREAKPOINTS

Design for:

360px mobile

390px mobile

430px large mobile

768px tablet

1024px laptop

1280px desktop

1440px desktop

1920px large screen

No horizontal overflow.

Tables must have responsive strategy.

65. DASHBOARD UI QUALITY

Use premium components:

Metric Cards

Trend Indicators

Sparkline/Charts

Modern Data Tables

Status Badges

Command Search

Sheet/Drawer

Dialog

Date Range Picker

Skeleton Loader

Toast Notifications

Empty States

Error States

Confirmation Dialogs

Tooltips

Breadcrumbs

66. FORM UX

Forms should be fast for billing/reception staff.

Use keyboard-friendly navigation.

Example shortcuts:

F2 New Patient

F3 New Booking

F4 New Bill

F6 Payment

F8 Print

F10 Search Patient

Esc Close Modal

Make shortcuts configurable later.

67. VALIDATION

Use Zod for all forms.

Validate:

Phone

Email

Required fields

Amounts

Dates

Discount percentage

Payment totals

Counter cash

Duplicate IDs

Patient duplicate warnings

Prevent payment greater than valid outstanding amount unless authorized.

68. LOADING / EMPTY / ERROR STATES

Every page must handle:

Loading

No Data

Error

Offline

Syncing

Permission Denied

Do not leave blank screens.

69. SECURITY

Protect healthcare and financial data.

Implement:

Supabase RLS

Secure authentication

Permission checks

Audit trail

Input sanitization

Rate limiting for sensitive functions

Secure Storage policies

Signed URLs for confidential diagnostic reports

Automatic logout option

Sensitive action confirmations

Never expose service role key in browser.

70. REPORT DOCUMENT SECURITY

Diagnostic reports should not use unrestricted public URLs by default.

Use private Supabase bucket.

Generate signed URLs after authorization.

Track downloads where possible.

71. BACKUP / RECOVERY READY

Structure application so administrators can later configure:

Database Backup

Report Storage Backup

Export Patient Data

Export Financial Data

Restore Strategy

72. DATE & TIME

Store database timestamps correctly.

Display local branch timezone.

Show human-readable exact timestamps.

Example:

22 Sep 2026, 05:34 PM

Financial and audit reports must use branch-local business date rules.

73. STATUS BADGES

Use consistent status badges.

Examples:

Paid – Green

Partial – Orange

Due – Red

Booked – Blue

Completed – Green

Cancelled – Gray/Red

Report Ready – Purple

Delivered – Green

Pending Sync – Amber

Sync Failed – Red

Counter Open – Green

Counter Closed – Gray

74. ADMIN EMPLOYEE MANAGEMENT

Admin can:

Create Employee

Edit Employee

Assign Branch

Assign Department

Assign Role

Configure Permissions

Activate

Suspend

Reset Password

Configure Counter Access

View Login History

View Employee Activity

75. BRANCH MANAGEMENT PAGE

Show branches as cards/table.

Each branch:

Branch Name

Branch Code

City

Manager

Counters

Employees

Today's Revenue

Status

Actions:

View

Edit

Manage Counters

Manage Employees

Reports

76. COUNTER MANAGEMENT PAGE

Show:

Counter Name

Branch

Status

Current Employee

Session Started

Today's Bills

Today's Collection

Last Closed

Actions:

View Session

Force Close – authorized only

History

Reconcile

77. DAILY CLOSING

Admin should be able to see daily branch closing summary.

For every branch:

Total counters

Closed counters

Open counters

Cash expected

Cash physical

Difference

Digital collection

Expenses

Refund

Net collection

Branch closing should not be finalized while mandatory counters remain open unless administrator overrides with reason.

78. FINANCIAL IMMUTABILITY

Once invoice/payment has been financially posted:

Do not allow direct amount editing.

Use:

Adjustment

Cancellation

Refund

Credit Note

with authorization and audit log.

79. DATABASE SEEDING

Create development seed data for:

1 Organization

2 Branches

3 Departments

3 Counters per branch

Admin

Receptionist

Billing Executive

Accountant

Lab Technician

Sample Services

Sample Patients

Sample Bookings

Sample Invoices

Keep seed data clearly separated from production data.

80. FIRST RUN SETUP

Create onboarding wizard:

Step 1
Organization Details

Step 2
Create First Branch

Step 3
Create Departments

Step 4
Create Billing Counters

Step 5
Create Admin/Employees

Step 6
Configure Services

Step 7
Invoice Settings

Step 8
Offline Device Setup

Finish

81. ROUTE STRUCTURE

Use clean routing similar to:

/login

/dashboard

/patients

/patients/:id

/bookings

/bookings/new

/bookings/:id

/billing/new

/invoices

/invoices/:id

/payments

/refunds

/diagnostics

/samples

/reports

/report-delivery

/counters

/counters/:id

/counter-session

/accounts

/expenses

/analytics

/employees

/branches

/settings

/sync-center

/audit-logs

82. PATIENT REPORT DELIVERY SEARCH SCREEN

Create optimized Report Delivery page.

Search using:

Patient ID

Patient Mobile

Booking Number

Report Number

Show cards:

Patient

Test

Report Ready Date

Booking

Status

Buttons:

Preview Report

Print

Deliver

Delivery History

After delivery disable normal Deliver button and show:

Delivered ✓

Allow authorized redelivery/reprint but record every action.

83. PRIVACY

Sensitive patient information should be shown only to authorized staff.

Mask fields where applicable.

Example:

Aadhaar:
XXXX XXXX 4586

Do not display confidential document links directly.

84. PERFORMANCE

Use pagination for large lists.

Use database indexes.

Use lazy loading.

Use route-level code splitting.

Use TanStack Query caching.

Avoid fetching thousands of rows unnecessarily.

Use debounced server search.

Target fast performance even with large datasets.

85. ACCESSIBILITY

Use semantic HTML.

Keyboard navigation.

Visible focus indicators.

Proper labels.

Accessible dialogs.

ARIA attributes where required.

High color contrast.

86. AUDITABLE REPORT DELIVERY REQUIREMENT

This rule is mandatory:

It must always be possible for an administrator to answer:

Which report was delivered?

For which patient?

On what date?

At exactly what time?

At which branch?

At which counter?

Which employee handed over the report?

Did the patient personally collect it?

If not, who collected it?

What was that person's relationship with patient?

What was their phone number?

Which delivery method was used?

Was acknowledgement/signature/OTP used?

The system architecture must preserve this history permanently.

87. AUDITABLE BILLING REQUIREMENT

For every rupee collected, administrator must be able to determine:

Branch

Counter

Counter Session

Employee

Patient

Booking

Invoice

Payment Method

Exact Time

Refund, if any

Cash Transfer, if any

Counter Closing Reconciliation

Never create financial transactions without this traceability.

88. UI MICROINTERACTIONS

Add subtle:

Hover effects

Button feedback

Animated counters

Smooth page transitions

Skeleton loading

Success animations for critical actions

Do not use distracting animations.

Keep application fast and professional.

89. CONFIRMATION DIALOGS

Require confirmation for:

Cancel Booking

Cancel Invoice

Refund

Delete Draft

Close Counter

Force Close Counter

Report Delivery

Employee Suspension

Permission Change

Branch Deactivation

Show consequences clearly before confirmation.

90. PRODUCTION QUALITY REQUIREMENTS

Do not leave TODO placeholders.

Do not use fake APIs when Supabase can be implemented.

Do not implement financial operations only on frontend.

Do not bypass RLS.

Do not use any unnecessarily.

Create reusable architecture.

Create database migrations.

Create TypeScript database types.

Create indexes.

Create RLS policies.

Create helper functions.

Create hooks.

Create error boundaries.

Create proper toast feedback.

Use clean folder structure.

91. RECOMMENDED PROJECT STRUCTURE

Organize approximately as:

src/
components/
components/ui/
components/layout/
components/dashboard/
components/patients/
components/bookings/
components/billing/
components/payments/
components/reports/
components/counters/
components/offline/

pages/

hooks/

lib/

services/

types/

integrations/supabase/

stores/

utils/

pwa/

supabase/
migrations/
functions/

Keep business logic separate from presentation components.

92. OFFLINE ARCHITECTURE REQUIREMENT

Create an OfflineDataService abstraction.

It should support:

saveLocal()

updateLocal()

queueSync()

getPendingSync()

markSynced()

markFailed()

resolveConflict()

Create centralized SyncManager.

Do not spread IndexedDB logic throughout UI components.

93. DATA INTEGRITY

Use database transactions where appropriate.

Critical processes such as:

Create Invoice + Invoice Items

Create Payment

Process Refund

Close Counter

should be atomic wherever possible.

Avoid partial financial writes.

94. BILLING SEARCH UX

Billing employee must quickly search patient using:

Phone

Patient ID

Name

Booking Number

Show recent patients.

Support walk-in patient registration directly from billing screen.

Minimize unnecessary clicks.

95. PRINT AFTER PAYMENT

After successful payment show confirmation screen:

Payment Successful

₹5,500 Received

Invoice: KOL/INV/2026/00045

Patient: Amit Das

Buttons:

Print Invoice

Print Receipt

New Billing

Patient Profile

Dashboard

96. KEY BUSINESS RULE

A counter employee cannot create cash billing unless:

Employee authenticated

Branch selected

Authorized counter selected

Counter session is OPEN

If counter session closed, show:

“Your billing counter is currently closed. Open a counter session before accepting cash transactions.”

97. FINAL DELIVERABLE

Create the complete application architecture, UI, Supabase schema, authentication, roles, permissions, PWA offline architecture, business logic, reporting structure and responsive design.

Start by generating:

Database schema and migrations

Authentication system

Role / permission architecture

Organization and branch management

Counter management

Counter opening/closing

Patient management

Service master

Booking

Billing

Payment

Invoice

Refund and due management

Diagnostic workflow

Report management

Report delivery tracking

Accounts and reconciliation

Offline/PWA synchronization

Analytics

Settings

Audit logs

Production polish

Do not skip any module.

When a module depends on another module, implement the database and underlying logic first.

The final product should feel like a premium commercial healthcare ERP/billing platform rather than a generic admin dashboard.

The application must be reliable enough for daily reception, billing, diagnostic and accounting operations across multiple healthcare branches and counters.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://healthsyn-pro.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b42c147b-fd0e-4cd5-b744-a23afe262fdf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
