# Notifications Page Documentation

## Overview
The Notifications Page serves as a centralized messaging system that enables administrators to send targeted messages to employees and view message history. It provides a simple interface for internal communication within the organization.

## Features

### Message Sending
- **Employee Selection**: Dropdown to select recipient from available employees
- **Message Composition**: Multi-line text area for message content
- **Send Functionality**: Button to dispatch messages with validation
- **Real-time Updates**: Messages appear immediately in history after sending

### Message History
- **Chronological Display**: Messages shown in reverse chronological order (newest first)
- **Read Status**: Visual indicators for read/unread messages
- **Message Details**: Shows sender, recipient, content, and timestamp
- **Delete Functionality**: Individual message deletion capability

### Message Management
- **Unread Counter**: Badge showing count of unread messages
- **Message Filtering**: Visual distinction between read and unread messages
- **Timestamp Display**: Formatted timestamps for all messages

## Page Layout

### Header Section
```
┌─────────────────────────────────────────────────┐
│ Notifications & Messaging                       │
│ Send targeted messages to your employees        │
└─────────────────────────────────────────────────┘
```

### Main Content Grid
```
┌─────────────────┬─────────────────────────────────┐
│ Send Message    │ Message History                 │
│                 │                                 │
│ Employee: [▼]   │ ┌─────────────────────────────┐ │
│                 │ │ Owner → Abel                 │ │
│ Message:        │ │ Please add the new...       │ │
│ [Text Area]     │ │ 2025-11-02 10:30 AM         │ │
│                 │ │ [Delete]                     │ │
│ [Send Message]  │ └─────────────────────────────┘ │
│                 │                                 │
└─────────────────┴─────────────────────────────────┘
```

## Design Elements

### Send Message Panel
- **Background**: Card background with border and rounded corners
- **Form Layout**: Vertical stack of form elements
- **Employee Selector**: Dropdown with all available employees
- **Message Input**: Multi-line textarea with placeholder text
- **Send Button**: Primary button with Send icon and hover effects

### Message History Panel
- **Header**: "Message History" title with unread count badge
- **Message List**: Vertical list of message cards
- **Unread Badge**: Red badge showing unread message count
- **Empty State**: Handles case when no messages exist

### Message Card Structure
```
┌─────────────────────────────────────┐
│ Owner → Abel Tekle •                │
│                                     │
│ Please add the new inventory items  │
│                                     │
│ 2025-11-02 10:30 AM                 │
│ [Delete Button]                     │
└─────────────────────────────────────┘
```

### Message Card States
- **Read Messages**: Muted background, no accent indicators
- **Unread Messages**: Primary accent background, small indicator dot
- **Hover Effects**: Subtle background changes on hover

## Technical Implementation

### State Management
- **Messages State**: Array of notification objects with full message data
- **Selected Employee**: Currently selected recipient for new messages
- **Message Content**: Controlled textarea for message composition

### Data Structures
```typescript
interface Notification {
  id: number
  from: string        // Always "Owner" for sent messages
  to: string          // Employee name
  message: string     // Message content
  timestamp: string   // Formatted date/time string
  read: boolean       // Read status
}

const employees = ["Abel Tekle", "Sara Getnet", "Dawit Tadesse"]
```

### Message Operations
- **Send Message**: Validates content, creates new notification object, adds to messages array
- **Delete Message**: Removes message from array by ID
- **Read Status**: Static read/unread status (no dynamic marking as read)

### Animations
- **Page Load**: Fade-in animations for header and panels
- **Panel Load**: Staggered animations (left panel first, then right)
- **Message Load**: Individual message animations with index-based delays
- **Button Interactions**: Scale animations on hover/tap

## User Experience Flow

1. **Compose Message**: User selects employee from dropdown
2. **Write Message**: User types message in textarea
3. **Send Message**: User clicks "Send Message" button
4. **Immediate Feedback**: Message appears at top of history list
5. **View History**: User can scroll through all sent messages
6. **Delete Messages**: User can remove individual messages using delete button

## Message Features

### Message Content
- **Rich Text Support**: Multi-line text with proper formatting
- **Length Validation**: Button disabled for empty messages
- **Real-time Preview**: No preview, but immediate history update

### Message Display
- **Sender/Recipient**: Clear "From → To" format
- **Timestamps**: Human-readable date/time format
- **Read Indicators**: Visual dot for unread messages
- **Action Buttons**: Delete button positioned bottom-right

### Message History
- **Chronological Order**: Newest messages appear first
- **Persistent Storage**: Messages persist during session
- **Performance**: Efficient rendering with proper key props

## Responsive Design

### Mobile Layout
- **Stacked Layout**: Send form on top, history below
- **Full Width**: Both panels span full width on mobile
- **Touch Targets**: Adequate button sizes for touch interaction

### Desktop Layout
- **Side-by-Side**: Two column layout for efficient space usage
- **Hover States**: Enhanced hover effects on desktop
- **Keyboard Navigation**: Full keyboard accessibility

## Communication Tasks

### Primary Use Cases
1. **Task Assignment**: "Please add the new inventory items"
2. **Status Updates**: "Check the sales report for today"
3. **Urgent Notifications**: "Update the stock levels"
4. **General Communication**: Any internal messaging needs

### Message Categories
- **Operational**: Inventory management, stock updates
- **Administrative**: Report generation, data entry
- **Urgent**: Time-sensitive tasks or issues
- **Informational**: General updates and announcements

## Security and Privacy

### Message Security
- **Internal Only**: Messages stay within the organization
- **No External Access**: No email or external integrations
- **Session Based**: Messages persist only during user session

### Data Handling
- **No Persistence**: Messages don't persist across sessions
- **Client-side Only**: All data stored in component state
- **No Encryption**: Plain text message storage

## Future Enhancements

### Planned Features
- **Message Templates**: Pre-defined message templates for common tasks
- **Bulk Messaging**: Send to multiple employees simultaneously
- **Message Scheduling**: Schedule messages for future delivery
- **Read Receipts**: Track when messages are read
- **Message Search**: Search through message history
- **File Attachments**: Attach documents or images to messages

### Integration Points
- **Email Integration**: Send messages via email for external employees
- **Push Notifications**: Mobile push notifications for urgent messages
- **Message Analytics**: Track message engagement and response times
- **Audit Logs**: Log all sent messages for compliance

### Advanced Features
- **Message Threads**: Group related messages into conversations
- **Priority Levels**: High, normal, low priority messages
- **Auto-delete**: Automatic deletion of old messages
- **Message Encryption**: Encrypt sensitive message content