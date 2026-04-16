# Permissions Page Documentation

## Overview
The Permissions Page is a role-based access control interface that allows administrators to manage employee permissions across different system modules. It provides a visual, intuitive way to grant or revoke access to various features and data within the application.

## Features

### Employee Management
- **Employee List**: Displays all employees with their names, roles, and current permission counts
- **Role-based Display**: Shows employee roles (Manager, Sales, Inventory) for context
- **Selection Interface**: Clickable employee cards that highlight when selected

### Permission Grid
- **Visual Permission Matrix**: Grid layout showing all available permissions
- **Toggle Interface**: Each permission has a visual toggle button with check/X icons
- **Permission Details**: Each permission shows name and description
- **Real-time Updates**: Permission changes reflect immediately in the UI

### Permission Categories
The system includes the following permissions:

1. **View Dashboard** - Access to dashboard overview
2. **View Sales** - View sales transactions
3. **Create Sales** - Create and edit sales
4. **View Products** - View product catalog
5. **Manage Products** - Add, edit, and delete products
6. **View Inventory** - Access inventory management
7. **View Reports** - Access business reports
8. **View Expenses** - View expense records
9. **Manage Expenses** - Add and edit expenses

## Page Layout

### Header Section
```
┌─────────────────────────────────────────────────┐
│ Permission Management                           │
│ Grant access permissions to your employees      │
└─────────────────────────────────────────────────┘
```

### Main Content Grid
```
┌─────────────────┬─────────────────────────────────┐
│ Employees       │ Permissions for [Employee Name] │
│                 │                                 │
│ • Abel Tekle    │ ┌─────────────────────────────┐ │
│   Manager       │ │ [✓] View Dashboard          │ │
│                 │ │     Access to dashboard...  │ │
│ • Sara Getnet   │ │ [✗] View Sales             │ │
│   Sales         │ │     View sales transacti... │ │
│                 │ │ ...                         │ │
│ • Dawit Tadesse │ └─────────────────────────────┘ │
│   Inventory     │                                 │
│                 │ [Save Permissions]             │
└─────────────────┴─────────────────────────────────┘
```

## Design Elements

### Employee List Panel
- **Background**: Card background with border and rounded corners
- **Employee Cards**: Individual buttons with hover animations
- **Selected State**: Primary color background and foreground for selected employee
- **Information Display**: Employee name (bold), role (muted text)
- **Animation**: Slide animation on hover (translateX: 4px)

### Permissions Panel
- **Header**: "Permissions for [Employee Name]" with dynamic employee name
- **Grid Layout**: Responsive grid (1 column mobile, 2 columns desktop)
- **Permission Cards**: Individual permission items with borders and hover effects
- **Toggle Buttons**: Circular indicators with check (green) or X (muted) icons
- **Color Coding**:
  - Selected permissions: Primary background with check icon
  - Unselected permissions: Border only with X icon

### Permission Card Structure
```
┌─────────────────────────────────────┐
│ ┌───┐                               │
│ │ ✓ │ Permission Name               │
│ └───┘ Description text...           │
└─────────────────────────────────────┘
```

### Save Button
- **Location**: Bottom of permissions panel
- **Design**: Full-width primary button with hover effects
- **Animation**: Scale animations on hover/tap
- **Function**: Persists permission changes (currently logs to console)

## Technical Implementation

### State Management
- **Selected Employee**: Currently selected employee object
- **Permissions State**: Set of permission IDs for the selected employee
- **Employee Data**: Static array of employee objects with permission arrays

### Data Structures
```typescript
const permissions = [
  { id: 1, name: "View Dashboard", description: "Access to dashboard overview" },
  { id: 2, name: "View Sales", description: "View sales transactions" },
  // ... more permissions
]

const employees = [
  {
    id: 1,
    name: "Abel Tekle",
    email: "abel@bizhub.com",
    role: "Manager",
    permissionIds: [1, 2, 3, 4, 6] // Array of permission IDs
  },
  // ... more employees
]
```

### Permission Toggle Logic
- **Add Permission**: If not in set, add permission ID
- **Remove Permission**: If in set, remove permission ID
- **State Updates**: Immediate UI updates without server calls

### Animations
- **Page Load**: Fade-in animations for header and panels
- **Panel Load**: Staggered animations (left panel first, then right)
- **Permission Load**: Individual permission animations with index-based delays
- **Interactions**: Hover and tap scale animations for buttons

## User Experience Flow

1. **Employee Selection**: User clicks on an employee from the left panel
2. **Permission Display**: Right panel updates to show current permissions for selected employee
3. **Permission Modification**: User clicks permission toggles to grant/revoke access
4. **Visual Feedback**: Immediate visual changes (check/X icons, background colors)
5. **Save Changes**: User clicks "Save Permissions" to persist changes

## Permission Logic

### Role-Based Defaults
- **Manager**: Full access (Dashboard, Sales, Products, Inventory)
- **Sales**: Sales and product viewing permissions
- **Inventory**: Product and inventory management permissions

### Permission Dependencies
- "Create Sales" typically requires "View Sales"
- "Manage Products" typically requires "View Products"
- "Manage Expenses" typically requires "View Expenses"

## Responsive Design

### Mobile Layout
- **Single Column**: Stacked layout with employees list on top
- **Full Width Panels**: Permissions grid spans full width below employees
- **Touch Friendly**: Larger touch targets for mobile interaction

### Desktop Layout
- **Two Column Grid**: Side-by-side layout for efficient space usage
- **Hover States**: Enhanced hover effects on desktop
- **Keyboard Navigation**: Full keyboard accessibility

## Security Considerations

### Access Control
- **Admin Only**: This page should only be accessible to administrators
- **Audit Trail**: Changes should be logged for compliance
- **Validation**: Server-side validation of permission changes

### Data Protection
- **Permission Sets**: Sensitive data that requires protection
- **Change Tracking**: Track who made permission changes and when
- **Rollback Capability**: Ability to revert permission changes if needed

## Future Enhancements

### Planned Features
- **Bulk Operations**: Select multiple employees and apply permission templates
- **Permission Templates**: Pre-defined permission sets for common roles
- **Permission Groups**: Hierarchical permission structure
- **Audit Logs**: Detailed logging of permission changes
- **Approval Workflow**: Multi-step approval for sensitive permission changes

### Integration Points
- **User Management**: Sync with external user directories
- **Role Templates**: Integration with organizational role definitions
- **Compliance**: Integration with compliance and audit systems