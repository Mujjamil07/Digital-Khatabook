# Digital Khatabook - Multi-Business Management

A React Native app for managing multiple businesses with real-time ledger synchronization.

## Features

### Multi-Business Support
- **Multiple Business Ownership**: Users can own multiple businesses
- **Business Partnerships**: Users can be partners in other businesses
- **Business Switching**: Easy switching between owned and partner businesses
- **Real-time Sync**: All data syncs in real-time across all business members

### Authentication Flow
- **First-time Signup**: Always shows Create Business / Join Business screen
- **Repeat Login**: Directly goes to dashboard if user has existing businesses
- **Business Setup**: Guided setup for new users or additional businesses

### Business Management
- **Create Business**: Start new business with unique invite codes
- **Join Business**: Use invite codes to join existing businesses
- **Business Switching**: Switch between businesses from profile or header
- **Role Management**: Clear distinction between owners and partners

### User Interface
- **Business Header**: Shows current business with quick switch option
- **Profile Section**: Business statistics and management options
- **Business Switcher**: Modal interface for switching between businesses
- **Dark Mode**: Full dark mode support throughout the app

## Technical Implementation

### Data Structure
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  currentBusinessId?: string;        // Currently active business
  ownedBusinesses?: string[];        // Businesses user owns
  partnerBusinesses?: string[];      // Businesses user is partner in
  createdAt: string;
}

interface Business {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  createdBy: string;
  owners: string[];                  // Array of owner user IDs
}
```

### Key Hooks
- `useAuth`: Manages authentication and user data
- `useBusiness`: Handles current business operations
- `useUserBusinesses`: Manages multiple business relationships
- `useBusinessOwners`: Fetches business member information

### Components
- `BusinessSetup`: Handles business creation and joining
- `BusinessSwitcher`: Modal for switching between businesses
- `BusinessHeader`: Shows current business with switch option
- `AuthScreen`: Handles login and signup

## Usage Flow

### New User
1. Sign up with email and password
2. Choose to create new business or join existing
3. If creating: Enter business name
4. If joining: Enter invite code
5. Access dashboard with business setup complete

### Existing User
1. Sign in with credentials
2. If multiple businesses: Choose which to access
3. If single business: Direct access to dashboard
4. Switch businesses anytime from profile or header

### Business Management
1. **Create Another Business**: From profile or business switcher
2. **Switch Business**: Tap business header or use switcher modal
3. **View Statistics**: See owned vs partner business counts
4. **Invite Others**: Share invite codes for collaboration

## Firebase Structure

### Collections
- `users`: User profiles with business relationships
- `businesses`: Business information and owner lists
- `customers`: Customer data linked to businesses
- `transactions`: Transaction records linked to customers and businesses

### Security Rules
- Users can only access data for businesses they're members of
- Business owners have full access to their business data
- Partners have read/write access to business data

## Development

### Setup
1. Install dependencies: `npm install`
2. Configure Firebase in `config/firebase.ts`
3. Run the app: `npm start`

### Key Files
- `app/_layout.tsx`: Main app routing and business logic
- `hooks/useUserBusinesses.ts`: Multi-business management
- `components/BusinessSwitcher.tsx`: Business switching interface
- `types/khatabook.ts`: TypeScript interfaces

### Adding New Features
1. Update types in `types/khatabook.ts`
2. Add business filtering to data hooks
3. Update UI components to handle multiple businesses
4. Test business switching functionality

## Business Logic

### Business Creation
- Generates unique invite code
- Sets creator as owner
- Updates user's owned businesses list
- Sets as current active business

### Business Joining
- Validates invite code
- Adds user to business owners
- Updates user's partner businesses list
- Sets as current active business

### Business Switching
- Updates user's current business ID
- Refreshes business data
- Updates UI to reflect new business
- Maintains user's business relationships

This implementation provides a robust foundation for multi-business management with real-time synchronization and intuitive user experience.


