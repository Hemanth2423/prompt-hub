# Building Prompt Buddy Chrome Extension

## Build Steps

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the extension:
   ```bash
   npm run build
   ```

3. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `dist` folder from your build

## Features Included

### Phase 1 - Database Setup
- PostgreSQL database with Row Level Security (RLS)
- 8 default example prompts seeded
- User authentication with Supabase

### Phase 2 - Chrome Extension Structure
- Clean popup interface (420x600px)
- Authentication flow (login/signup)
- Session management

### Phase 3 - Prompt Management
- **Search**: Fuzzy search bar filters prompts by heading or text
- **Create**: Chat-style input at bottom to add new prompts
- **Edit**: Click any user prompt to edit heading and text inline
- **Delete**: Trash icon on user prompts (with confirmation)
- **Reorder**: Drag and drop prompts to change order
- **Copy**: One-click copy to clipboard with visual feedback

## Usage

1. **Sign Up**: Create an account on first launch
2. **Browse**: View 8 example prompts immediately
3. **Search**: Type in search bar to filter prompts
4. **Create**: Fill in heading and prompt text, then click send
5. **Edit**: Click on any prompt you created to edit it
6. **Reorder**: Drag prompts to rearrange them
7. **Copy**: Click copy icon to copy prompt to clipboard
8. **Delete**: Click trash icon to remove a prompt

## Development

For development, you can run:
```bash
npm run dev
```

This will start a development server, but note that for Chrome extension testing, you'll need to build and load the extension.

## Environment Variables

Make sure your `.env` file contains:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

These are already configured if you're using the provided Supabase database.
