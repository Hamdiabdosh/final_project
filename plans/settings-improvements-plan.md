# Settings Page Improvements Plan

## Current State
- General: Business name, currency, tax rate, email
- Appearance: Theme, accent color, font size, sidebar style, toggles
- Notifications: Sound settings, desktop/email toggles
- Backup: Full/partial backup, restore, auto-backup
- Security: Coming soon placeholder

---

## 1. Security Settings

### 1.1 Password & Authentication
| Feature | Description |
|---------|-------------|
| Change Password | Form to update current password |
| Two-Factor Authentication | Enable/disable 2FA with QR code setup |
| Session Timeout | Auto logout after inactivity (15/30/60 min) |
| Login History | View recent login attempts with IP/location |

### 1.2 Access Control
| Feature | Description |
|---------|-------------|
| Role Management | Add/edit user roles (owner, manager, employee) |
| Permission Matrix | Granular permissions per feature |
| IP Whitelist | Restrict access by IP address |
| Activity Log | Track all user actions |

### 1.3 Data Protection
| Feature | Description |
|---------|-------------|
| Encryption | Toggle data encryption at rest |
| Data Retention | Set how long to keep records |
| GDPR Tools | Export/delete user data |

---

## 2. Additional Settings to Add

### 2.1 Business Settings
| Feature | Description |
|---------|-------------|
| Business Details | Address, phone, website, logo upload |
| Fiscal Year | Define accounting year start |
| Currency Formatting | Symbol position, decimal places |
| Tax Settings | Tax number, inclusive/exclusive pricing |

### 2.2 Invoice & Receipt
| Feature | Description |
|---------|-------------|
| Invoice Prefix | Custom invoice numbers |
| Receipt Template | Logo, footer text, terms |
| Auto-increment | Next invoice number |
| Default Discount | Percentage for auto-calculations |

### 2.3 Employee Management
| Feature | Description |
|---------|-------------|
| Working Hours | Default shift times |
| Commission Rates | Sales commission % by role |
| Leave Policies | Annual/sick leave defaults |
| Attendance | Auto-clock-in/out settings |

### 2.4 Integrations
| Feature | Description |
|---------|-------------|
| API Keys | Generate for third-party apps |
| Webhooks | Configure endpoint URLs |
| Printers | Network printer setup |
| Barcode Scanners | USB/bluetooth device pairing |

### 2.5 System
| Feature | Description |
|---------|-------------|
| Language | UI and report language |
| Timezone | Display times correctly |
| Date Format | DD/MM/YYYY or MM/DD/YYYY |
| Debug Mode | Development logging toggle |

---

## 3. Recommended Priority

### High Priority (Must Have)
1. Security → Password Change
2. Security → Session Timeout
3. Security → Login History
4. Business → Currency Formatting
5. Invoice → Invoice Prefix

### Medium Priority (Should Have)
1. Security → 2FA
2. Business → Tax Settings
3. Integrations → API Keys
4. System → Language/Timezone

### Low Priority (Nice to Have)
1. Security → IP Whitelist
2. Employee → Commission Rates
3. Integrations → Webhooks
4. System → Debug Mode

---

## 4. File Changes Required

| File | Changes |
|------|---------|
| `frontend/app/dashboard/settings/page.tsx` | Add all new settings sections |
| `frontend/app/dashboard/settings/security/page.tsx` | Create separate security page |
| `frontend/app/dashboard/settings/business/page.tsx` | Create separate business page |
| `backend/src/controllers/settingsController.js` | New endpoints for settings |
| `backend/src/db/migrations/xxx_add_settings_tables.js` | Database schema for settings |

---

## 5. Implementation Approach

**Phase 1**: Security Settings (Password, Session, 2FA)
**Phase 2**: Business & Invoice Settings
**Phase 3**: Integrations & System Settings

Each phase can be implemented independently with its own tab.
