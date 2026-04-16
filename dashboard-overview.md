# BizHub Dashboard Overview

## What the Dashboard Has

The BizHub platform features a comprehensive dashboard system with separate interfaces for owners/managers and employees. The main dashboard includes the following key sections:

### Owner/Manager Dashboard Features:
- **Main Dashboard**: Overview with key performance indicators (KPIs) including total revenue, total expenses, net profit, and total products count
- **Sales Management**: Track and manage all sales transactions
- **Product Management**: Manage product catalog and inventory
- **Expense Tracking**: Monitor and record business expenses
- **Reports**: Generate detailed business reports and analytics
- **Employee Management**: Manage employee accounts and information
- **Permissions**: Control access levels and user permissions
- **Notifications**: System alerts and notifications
- **Inventory**: Monitor stock levels and inventory management
- **Settings**: Configure system settings and preferences

### Employee Dashboard Features:
- **Employee Dashboard**: Quick access to daily tasks and performance metrics
- **New Sale**: Record new sales transactions
- **Stock Check**: View available inventory levels
- **Performance Tracking**: Monitor personal sales performance and statistics

## What the Owner Does

The owner/manager has full administrative access to the platform and is responsible for:

- **Business Oversight**: Monitor overall business performance through KPIs and reports
- **Financial Management**: Track revenue, expenses, and profitability
- **Inventory Control**: Manage product stock levels and receive low stock alerts
- **Employee Administration**: Add, manage, and monitor employee accounts
- **Permission Management**: Set access levels for different users
- **System Configuration**: Adjust settings and system preferences
- **Data Analysis**: Generate and review detailed business reports
- **Notification Management**: Handle system alerts and communications

## What the Employee Does

Employees have limited access focused on their daily operational tasks:

- **Sales Recording**: Process and record new sales transactions
- **Stock Monitoring**: Check current inventory levels
- **Performance Review**: View personal sales statistics and performance metrics
- **Daily Tasks**: Access quick actions for common daily operations
- **Transaction History**: Review recent sales transactions

## Dashboard Key Components

### KPI Cards
- Total Revenue (with trend indicators)
- Total Expenses (with trend indicators)
- Net Profit (with trend indicators)
- Total Products count

### Charts and Analytics
- Sales performance charts
- Recent sales activity
- Performance score tracking

### Alerts System
- Low stock warnings
- System notifications

### Navigation
- Intuitive sidebar navigation for all sections
- Mobile-responsive design
- Quick logout functionality

The platform is designed to provide owners with comprehensive business management tools while giving employees focused access to their essential daily functions.

## Modals and Forms

### Product Management Modal (Add/Edit Product)
**Basic Information Section:**
- Product Name (text input, required)
- SKU (text input, required)
- Category (dropdown with option to add new category, required)
- Barcode (text input, optional)

**Pricing & Stock Section:**
- Quantity (number input, required)
- Low Threshold (number input, required)
- Cost Price (ETB, number input, required)
- Retail Price (ETB, number input, required)
- Wholesale Price (ETB, number input, required)
- Reorder Level (number input, required)
- Wholesale Quantity (Min. Order, number input, required)
- Last Restocked (date input, required)

**Additional Features:**
- Product Image Upload (file input with preview)
- Dynamic category creation

### New Sale Interface
**Product Selection:**
- Grid display of available products
- Product Detail Modal with pricing options (Retail vs Dozen)

**Cart Management:**
- Add/remove products
- Quantity adjustment controls
- Real-time total calculation

**Payment Processing:**
- Payment Method Selection: Cash, Bank Transfer, Mobile Agent
- Checkout functionality with sale recording

### Add Expense Modal
**Expense Details:**
- Category (dropdown: Rent, Utilities, Salaries, Transport, Supplies, Marketing, Equipment, Other)
- Amount (ETB, number input, required)
- Date (date input, required)
- Note (textarea, optional)

### Common Modal Features
- Responsive design with backdrop overlay
- Animated transitions (scale and opacity)
- Form validation
- Cancel and Save/Submit buttons
- Mobile-optimized layouts