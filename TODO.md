# TODO: Improve Display Screen UI for COMPASS Maritime Training Center Queue Management System

## Theme Updates
- [ ] Apply consistent sky blue (#87CEEB) as primary color
- [ ] Use white and soft gradients as secondary backgrounds
- [ ] Add maritime background elements (floating waves) via CSS pseudo-elements and animations

## Layout Improvements
- [ ] Increase "Now Serving" ticket display font size to 140px+
- [ ] Modify nowServing state to object {counter_id: ticket} for multiple counters
- [ ] Update rendering to display current ticket for each counter simultaneously
- [ ] Limit recent completed tickets to last 3 with subtle gradients and status icons
- [ ] Ensure clock and announcements remain in top-right/header area

## Animations & Feedback
- [ ] Add smooth fade/slide transitions for ticket changes
- [ ] Implement subtle animation when new ticket is called
- [ ] Add highlight/animated border or background glow for currently served tickets

## Accessibility
- [ ] Increase font sizes for large readable tickets and counter info
- [ ] Ensure high contrast for visibility from a distance
- [ ] Add keyboard/screen-reader friendly features if needed

## Responsiveness
- [ ] Refine media queries for better scaling on large monitors/TVs
- [ ] Maintain clarity on tablets and different screen sizes
- [ ] Ensure multiple counters display clearly simultaneously

## Files to Edit
- [ ] Update frontend/src/pages/DisplayScreenPage.jsx for state management and rendering
- [ ] Update frontend/src/styles/DisplayScreen.css for colors, animations, layouts, and fonts

## Testing & Verification
- [ ] Test on different screen sizes
- [ ] Verify animations and responsiveness
- [ ] Run the app to check overall UI improvements
