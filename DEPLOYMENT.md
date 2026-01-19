# EzyHelpers Handbook - Deployment Guide

## 🚀 Production Deployment to Vercel

This guide explains how to deploy the EzyHelpers Employee Onboarding Handbook to Vercel at **onboarding.ezyhelpers.com**.

---

## Prerequisites

Before deploying, ensure you have:

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **Domain Access**: Ability to configure DNS for `ezyhelpers.com`
3. **Database**: MySQL/TiDB database (already configured in Manus)
4. **Environment Variables**: All required secrets (already configured in Manus)

---

## Deployment Steps

### Option 1: Deploy from Manus UI (Recommended)

1. **Create a Checkpoint**
   - The checkpoint has already been created
   - This captures the current state of the application

2. **Click "Publish" Button**
   - Open the Management UI (right panel)
   - Click the "Publish" button in the header
   - The application will be automatically deployed to Manus hosting

3. **Configure Custom Domain**
   - Go to Settings → Domains in the Management UI
   - Add custom domain: `onboarding.ezyhelpers.com`
   - Follow the DNS configuration instructions
   - Wait for DNS propagation (usually 5-15 minutes)

### Option 2: Export to Vercel

If you prefer to host on Vercel instead of Manus:

1. **Export Code to GitHub**
   - Go to Settings → GitHub in the Management UI
   - Select repository owner and name
   - Click "Export" to create a new GitHub repository

2. **Connect to Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your GitHub repository
   - Vercel will auto-detect the framework settings

3. **Configure Environment Variables**
   
   In Vercel dashboard, add these environment variables:
   
   ```
   DATABASE_URL=<your-mysql-connection-string>
   JWT_SECRET=<your-jwt-secret>
   OAUTH_SERVER_URL=<manus-oauth-url>
   VITE_APP_ID=<manus-app-id>
   VITE_OAUTH_PORTAL_URL=<manus-oauth-portal>
   OWNER_OPEN_ID=<owner-openid>
   OWNER_NAME=<owner-name>
   BUILT_IN_FORGE_API_URL=<forge-api-url>
   BUILT_IN_FORGE_API_KEY=<forge-api-key>
   VITE_FRONTEND_FORGE_API_KEY=<frontend-forge-key>
   VITE_FRONTEND_FORGE_API_URL=<frontend-forge-url>
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete (2-3 minutes)

5. **Configure Custom Domain**
   - Go to Project Settings → Domains
   - Add `onboarding.ezyhelpers.com`
   - Configure DNS records as instructed by Vercel

---

## DNS Configuration

### For Manus Hosting

Add a CNAME record:
```
Type: CNAME
Name: onboarding
Value: <provided-by-manus>
TTL: 3600
```

### For Vercel Hosting

Add a CNAME record:
```
Type: CNAME
Name: onboarding
Value: cname.vercel-dns.com
TTL: 3600
```

---

## Post-Deployment Checklist

After deployment, verify:

- [ ] **Authentication Works**: Test login/logout flow
- [ ] **Database Connection**: Verify handbook sections load
- [ ] **Progress Tracking**: Mark a section complete and verify it persists
- [ ] **Admin Panel**: Access admin panel with admin account
- [ ] **Analytics**: View analytics dashboard as admin
- [ ] **Mobile Responsive**: Test on mobile devices
- [ ] **Custom Domain**: Verify `onboarding.ezyhelpers.com` resolves correctly
- [ ] **HTTPS**: Ensure SSL certificate is active

---

## Database Seeding

The handbook sections are already seeded in the database. If you need to re-seed:

```bash
node scripts/seed-handbook.mjs
```

This will populate all 12 handbook sections with content from the markdown files.

---

## User Management

### Making a User an Admin

1. **Via Database UI** (Manus Management UI → Database tab):
   - Find the user in the `users` table
   - Change `role` from `user` to `admin`
   - Save changes

2. **Via SQL**:
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'user@ezyhelpers.com';
   ```

### Owner Auto-Admin

The project owner (specified by `OWNER_OPEN_ID`) is automatically assigned admin role on first login.

---

## Monitoring & Maintenance

### Analytics Dashboard

Admins can access analytics at `/admin/analytics` to view:
- Section view counts
- Completion rates
- User engagement metrics
- Recent activity

### User Management

Admins can access user management at `/admin` to view:
- All registered users
- User roles and login methods
- Last sign-in dates
- User statistics

---

## Troubleshooting

### Issue: Users Can't Log In

**Solution**: Verify OAuth configuration
- Check `OAUTH_SERVER_URL` and `VITE_OAUTH_PORTAL_URL`
- Ensure `VITE_APP_ID` matches your Manus app ID

### Issue: Handbook Sections Not Loading

**Solution**: Check database connection
- Verify `DATABASE_URL` is correct
- Ensure database is accessible from deployment environment
- Check if sections are seeded (run seed script if needed)

### Issue: Progress Not Saving

**Solution**: Verify database write permissions
- Check database user has INSERT/UPDATE permissions
- Review server logs for database errors

### Issue: Admin Panel Shows "Access Denied"

**Solution**: Verify user role
- Check user's `role` field in database
- Ensure it's set to `admin` not `user`

---

## Security Considerations

### Environment Variables

- **Never commit** `.env` files to version control
- Use Vercel/Manus environment variable management
- Rotate `JWT_SECRET` periodically

### Database Security

- Use strong database passwords
- Enable SSL for database connections
- Restrict database access to deployment IPs only

### Authentication

- OAuth is handled by Manus platform
- Session cookies are HTTP-only and secure
- JWT tokens expire after configured duration

---

## Performance Optimization

### Database Indexes

The schema includes indexes on:
- `user_progress.user_id`
- `user_progress.section_id`
- `analytics_events.user_id`
- `analytics_events.event_type`
- `analytics_events.created_at`

These optimize common queries for progress tracking and analytics.

### Caching

Consider adding caching for:
- Handbook section content (rarely changes)
- User progress data (cache per user)
- Analytics aggregations (cache for 5-10 minutes)

---

## Backup & Recovery

### Database Backups

- Enable automatic backups in your database provider
- Test restore procedures regularly
- Keep at least 7 days of backups

### Code Backups

- Code is version-controlled in Git
- Each checkpoint in Manus creates a snapshot
- GitHub repository serves as backup

---

## Scaling Considerations

### Current Capacity

The application can handle:
- **Users**: Thousands of concurrent users
- **Sections**: 12 sections (can be extended)
- **Analytics**: Millions of events

### Future Scaling

If you need to scale:
- Add database read replicas for analytics queries
- Implement Redis caching for frequently accessed data
- Use CDN for static assets
- Consider serverless functions for heavy analytics

---

## Support & Contact

For deployment issues or questions:
- **Manus Support**: https://help.manus.im
- **Documentation**: Refer to project README.md
- **Database Issues**: Check Management UI → Database tab

---

## Version Information

- **Application**: EzyHelpers Onboarding Handbook
- **Framework**: React 19 + Express 4 + tRPC 11
- **Database**: MySQL/TiDB
- **Deployment**: Vercel or Manus Hosting
- **Domain**: onboarding.ezyhelpers.com

---

## Next Steps

After successful deployment:

1. **Test All Features**: Go through the checklist above
2. **Invite Users**: Share the handbook URL with employees
3. **Monitor Analytics**: Check admin dashboard regularly
4. **Gather Feedback**: Ask users for improvement suggestions
5. **Update Content**: Use admin panel to update handbook sections as needed

---

**Deployment Date**: January 2026  
**Status**: Production Ready ✅  
**Live URL**: https://onboarding.ezyhelpers.com (after DNS configuration)
