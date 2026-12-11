# Requirements Document

## Introduction

The Content app adds a draft/publish content layer for the public landing page. Members edit draft content for site settings, hero, about, services and the team-section intro. Administrators with publish rights publish that content, and visitors see only the published copy. A preview endpoint shows the draft landing page to authenticated users. The app also provides an aggregate public home endpoint, an admin dashboard overview endpoint, and a public contact form that stores messages and notifies the team by email.

These requirements are derived from the approved design document (`design.md`) and follow its decisions D1 to D9.

## Glossary

- **Content_API**: The Django REST Framework endpoints of the `content` app, under `/api/admin/` and `/api/public/`.
- **Content_Service**: The service layer (`content/services.py`) that implements draft updates, publishing, unpublishing, reordering, home assembly and contact handling.
- **Section**: One of the four singleton content documents: Site_Settings, Hero_Section, About_Section, Team_Section_Intro.
- **Site_Settings**: Singleton Section holding team name, contact email, phone, social links, footer text and logo.
- **Hero_Section**: Singleton Section holding headline, subheadline, call-to-action label and call-to-action URL.
- **About_Section**: Singleton Section holding intro, mission, vision and values.
- **Team_Section_Intro**: Singleton Section holding the heading and intro of the team section.
- **Service**: A non-singleton content item describing one offered service, with its own draft and published copy.
- **Content_Item**: A Section or a Service.
- **Draft_Data**: The JSON document of a Content_Item that members edit.
- **Published_Data**: The JSON document of a Content_Item that visitors see. A null value means the Content_Item is not published.
- **Revision**: A positive integer on a Content_Item that increases by 1 on every draft write.
- **State**: The computed status of a Content_Item: `unpublished` (Published_Data is null), `published` (published copy equals draft copy), or `modified` (published copy exists and differs from the draft copy).
- **Draft_Logo**: The logo image file stored for the draft copy of Site_Settings.
- **Published_Logo**: The logo image file stored for the published copy of Site_Settings.
- **Member**: An authenticated, active user without publish rights.
- **Publisher**: An authenticated, active user who passes the `CanPublish` permission.
- **Visitor**: A client that sends no valid credentials to a public endpoint.
- **Section_Schema**: The strict DRF serializer that defines the allowed keys, types and bounds of the data of one Content_Item type.
- **Publish_Completeness_Rule**: The set of fields that must be non-blank in Draft_Data before the Content_Item can be published: Site_Settings `team_name` and `contact_email`, Hero_Section `headline`, About_Section `intro`, Service `title` and `description`, Team_Section_Intro `heading`.
- **Home_Response**: The JSON body returned by `GET /api/public/home/`.
- **Home_Cache**: The cache entry `content:home:sections` that holds the published section payload.
- **Preview_Response**: The JSON body returned by `GET /api/admin/content/preview/`.
- **Overview_Response**: The JSON body returned by `GET /api/admin/overview/`.
- **Contact_Message**: A stored visitor inquiry (`ContactMessage` model).
- **Contact_Form**: The request body of `POST /api/public/contact/`, including the honeypot field `website`.
- **Notification_Status**: The email delivery status of a Contact_Message: `pending`, `sent`, `failed` or `skipped`.
- **Contact_Throttle**: The pair of per-IP rate limits `contact_burst` (2 per minute) and `contact` (5 per hour).
- **Mail_Backend**: The Django email backend used to send notifications.
- **Notification_Command**: The management command `send_pending_contact_notifications`.
- **Public_Allow_List**: The set of keys documented for the Home_Response. No other key is emitted.

## Requirements

### Requirement 1: Singleton Section Models

**User Story:** As a site administrator, I want exactly one record for each landing page section, so that the site has one unambiguous source of content per section.

#### Acceptance Criteria

1. THE Content_Service SHALL store each of Site_Settings, Hero_Section, About_Section and Team_Section_Intro as a single row that holds Draft_Data, Published_Data, Revision, updated_at, updated_by, published_at and published_by.
2. THE Content_API database schema SHALL enforce a unique `singleton_key` column with a check constraint that limits the value to 1 on each Section table.
3. WHEN a Section row does not exist and a Content_Service operation loads the Section, THE Content_Service SHALL create the row with empty Draft_Data and null Published_Data.
4. IF two concurrent operations load a Section whose row does not exist, THEN THE Content_Service SHALL return the same single row to both operations.
5. IF code attempts to create a second row for a Section, THEN THE Content_API database schema SHALL reject the insert with an integrity error.
6. IF code attempts to delete a Section row, THEN THE Content_Service SHALL raise a protected-object error and keep the row.
7. THE Content_API SHALL expose no endpoint that creates or deletes a Section.

### Requirement 2: Service Model

**User Story:** As a site administrator, I want each offered service to be a separate content item, so that I can publish, unpublish and delete services independently.

#### Acceptance Criteria

1. THE Content_Service SHALL store each Service as one row that holds Draft_Data, Published_Data, Revision, created_at, updated_at, updated_by, published_at and published_by.
2. THE Content_Service SHALL store the display order of a Service as the `order` key inside the Service Draft_Data and Published_Data.
3. IF a request would create a Service while 50 Service rows exist, THEN THE Content_API SHALL reject the request with a 400 response.
4. THE Content_Service SHALL compute the State of every Content_Item from the stored data and SHALL NOT store the State.
5. WHEN Published_Data of a Content_Item is null, THE Content_Service SHALL report the State as `unpublished`.
6. WHEN Published_Data of a Content_Item is not null and equals the draft snapshot, THE Content_Service SHALL report the State as `published`.
7. WHEN Published_Data of a Content_Item is not null and differs from the draft snapshot, THE Content_Service SHALL report the State as `modified`.
8. THE Content_Service SHALL include the Draft_Logo and Published_Logo file names in the Site_Settings snapshot used for State comparison.

### Requirement 3: Draft Editing and Schema Validation

**User Story:** As a member, I want to save partial or complete drafts, so that I can prepare landing page content before it goes live.

#### Acceptance Criteria

1. WHEN a Member or Publisher sends a GET request to a Section or Service admin endpoint, THE Content_API SHALL return an envelope with `draft`, `published`, `state`, `revision`, `updated_at`, `updated_by`, `published_at` and `published_by`.
2. WHEN a Member or Publisher sends a valid PUT or PATCH request to a Section or Service admin endpoint, THE Content_Service SHALL store the validated data as Draft_Data, increase the Revision by 1 and record the user in `updated_by`.
3. WHEN a PATCH request is received, THE Content_Service SHALL merge the supplied keys into the existing Draft_Data before validation.
4. THE Content_Service SHALL validate Draft_Data against the Section_Schema of the Content_Item on every draft write.
5. IF a draft write contains a key that the Section_Schema does not declare, THEN THE Content_API SHALL reject the request with a 400 response that names the unknown key.
6. IF a draft write contains a value that exceeds the length, item-count or type bounds of the Section_Schema, THEN THE Content_API SHALL reject the request with a 400 response and leave the Draft_Data unchanged.
7. IF a draft write contains a URL whose scheme is not `http` or `https`, THEN THE Content_API SHALL reject the request with a 400 response.
8. WHEN a Hero_Section `cta_url` starts with `/` or `#`, THE Content_Service SHALL accept the value as a site-relative link.
9. WHEN a draft text value contains HTML tags, THE Content_Service SHALL strip the tags before storing the value.
10. IF a draft text value contains a NUL or other control character that the field does not allow, THEN THE Content_API SHALL reject the request with a 400 response.
11. IF the serialized Draft_Data exceeds 20,000 bytes, THEN THE Content_API SHALL reject the request with a 400 response and leave the Draft_Data unchanged.
12. WHEN a draft write contains blank values for required-to-publish fields, THE Content_Service SHALL accept the write.
13. IF a draft write supplies an `expected_revision` that differs from the current Revision, THEN THE Content_API SHALL respond with 409 and the current Revision, and THE Content_Service SHALL leave the Draft_Data unchanged.
14. THE Content_API SHALL expose no endpoint that accepts Published_Data as input.
15. WHEN a draft write fails for any reason, THE Content_Service SHALL leave the Draft_Data, Revision and Published_Data unchanged.
16. WHEN a Service draft contains `technologies`, THE Content_Service SHALL trim each name, remove case-insensitive duplicates and reject more than 20 names or any name longer than 50 characters.

### Requirement 4: Draft and Published Separation

**User Story:** As a site administrator, I want draft edits to stay invisible to visitors, so that unfinished content never appears on the public site.

#### Acceptance Criteria

1. WHEN any draft write, logo upload, logo removal, service creation or service reorder succeeds, THE Content_Service SHALL leave Published_Data, Published_Logo and published_at of every Content_Item unchanged.
2. WHILE a Content_Item has State `modified`, THE Content_API SHALL return the Published_Data of that Content_Item in the Home_Response.
3. THE Content_Service SHALL build the Home_Response only from Published_Data, Published_Logo, public projects and public team profiles.
4. WHEN a Visitor requests the Home_Response, THE Content_API SHALL omit every value that exists only in Draft_Data.
5. WHEN a draft value is overwritten after its previous value was published, THE Content_API SHALL continue to return the previously published value in the Home_Response until a publish occurs.

### Requirement 5: Publishing Sections and Services

**User Story:** As a publisher, I want to publish a reviewed draft in one atomic step, so that the live site never shows half-written content.

#### Acceptance Criteria

1. WHEN a Publisher sends POST to a Section publish endpoint, THE Content_Service SHALL validate the Draft_Data against the Section_Schema and the Publish_Completeness_Rule, copy the validated Draft_Data to Published_Data, set published_at and published_by, and return the envelope with State `published`.
2. WHEN a Publisher publishes Site_Settings, THE Content_Service SHALL copy the Draft_Logo file name to the Published_Logo field without copying the file content.
3. IF the Draft_Data fails the Publish_Completeness_Rule, THEN THE Content_API SHALL respond with 400 and field errors, and THE Content_Service SHALL change no data.
4. IF a publish request supplies a `revision` that differs from the current Revision, THEN THE Content_API SHALL respond with 409 and the current Revision, and THE Content_Service SHALL change no data.
5. THE Content_Service SHALL perform each publish inside a database transaction that locks the Content_Item row.
6. IF a publish fails for any reason, THEN THE Content_Service SHALL leave the database unchanged and SHALL NOT invalidate the Home_Cache.
7. WHEN a publish transaction commits, THE Content_Service SHALL invalidate the Home_Cache.
8. WHEN a Publisher publishes a Content_Item twice without a draft edit in between, THE Content_Service SHALL keep Published_Data identical after both publishes.
9. WHEN a publish replaces a Published_Logo, THE Content_Service SHALL delete the replaced logo file after commit only if neither the Draft_Logo nor the new Published_Logo references the file.
10. WHEN the Draft_Logo is empty and a Publisher publishes Site_Settings, THE Content_Service SHALL clear the Published_Logo.

### Requirement 6: Service Lifecycle Operations

**User Story:** As a publisher, I want to control each service individually and publish order changes together, so that I can manage the services list without partial states.

#### Acceptance Criteria

1. WHEN a Member or Publisher sends POST to the services list endpoint with valid data, THE Content_Service SHALL create a Service with that data as Draft_Data and null Published_Data.
2. WHEN a Publisher sends POST to a Service unpublish endpoint, THE Content_Service SHALL set Published_Data, published_at and published_by to null and leave the Draft_Data unchanged.
3. WHEN a Service is unpublished, THE Content_Service SHALL remove the Service from the Home_Response and keep the Service in the Preview_Response and the admin list.
4. WHEN a Publisher sends DELETE to a Service endpoint, THE Content_Service SHALL delete the Service, set `service` to null on related Contact_Messages and invalidate the Home_Cache after commit.
5. WHEN a Member or Publisher sends POST to the reorder endpoint with an `ids` list that contains every Service id exactly once, THE Content_Service SHALL set the draft `order` of each Service to its position in the list and increase the Revision of each changed Service by 1.
6. IF the `ids` list of a reorder request omits an id, repeats an id or contains an unknown id, THEN THE Content_API SHALL respond with 400 and leave all Services unchanged.
7. WHEN a reorder succeeds, THE Content_Service SHALL leave Published_Data of every Service unchanged.
8. WHEN a Publisher sends POST to the publish-all endpoint, THE Content_Service SHALL validate every Service in one transaction and publish every Service whose published copy differs from its validated draft.
9. IF any Service fails validation during publish-all, THEN THE Content_API SHALL respond with 400 and per-service errors keyed by Service id, and THE Content_Service SHALL publish none of the Services.
10. WHEN publish-all is preceded by a reorder, THE Content_Service SHALL make the public Service order equal the order of the submitted `ids`.
11. THE Content_Service SHALL return public Services sorted by `order` and then by `id`.
12. THE Content_API SHALL route the reorder and publish-all actions without conflict with Service detail routes by restricting the Service id to digits.

### Requirement 7: Site Logo Upload

**User Story:** As a member, I want to upload a draft logo, so that a new logo can be reviewed before it replaces the live one.

#### Acceptance Criteria

1. WHEN a Member or Publisher sends a multipart POST with a `logo` file to the logo endpoint, THE Content_Service SHALL store the file as the Draft_Logo under a random file name, increase the Site_Settings Revision by 1 and leave the Published_Logo unchanged.
2. IF the uploaded file exceeds the configured maximum size (default 2 MB), THEN THE Content_API SHALL respond with 400 and an error keyed `logo`.
3. IF the uploaded file is not real JPEG, PNG or WebP image content, THEN THE Content_API SHALL respond with 400 and an error keyed `logo`.
4. IF the uploaded file has an extension outside the allowed list, THEN THE Content_API SHALL respond with 400 and an error keyed `logo`.
5. WHEN a Member or Publisher sends DELETE to the logo endpoint, THE Content_Service SHALL clear the Draft_Logo and leave the Published_Logo unchanged.
6. WHEN a Draft_Logo is replaced or cleared, THE Content_Service SHALL delete the previous draft file after commit only if the Published_Logo does not reference the file.
7. IF the database save fails after a logo file was stored, THEN THE Content_Service SHALL delete the stored file.
8. WHEN an upload is rejected, THE Content_Service SHALL leave the existing Draft_Logo and Published_Logo unchanged.

### Requirement 8: Draft Preview

**User Story:** As a member, I want to see the landing page as it would look with all drafts published, so that I can review content before requesting publication.

#### Acceptance Criteria

1. WHEN an authenticated active user sends GET to `/api/admin/content/preview/`, THE Content_API SHALL return the Preview_Response built from Draft_Data and the Draft_Logo.
2. THE Preview_Response SHALL contain every key of the Home_Response plus `preview` set to true and a `meta` object.
3. THE Content_Service SHALL include every Service row in the Preview_Response in draft order, including Services that were never published.
4. THE Content_Service SHALL include in `meta` the State, Revision, updated_at, published_at and a `publishable` flag for each Section, and the id, State, Revision and `publishable` flag for each Service.
5. THE Content_Service SHALL set `publishable` to true only when the Draft_Data passes the Section_Schema and the Publish_Completeness_Rule.
6. THE Content_Service SHALL fill `featured_projects` and `team_preview` in the Preview_Response from the same live public data as the Home_Response.
7. THE Content_API SHALL send the header `Cache-Control: no-store` with the Preview_Response.
8. THE Content_Service SHALL neither read nor write the Home_Cache when it builds the Preview_Response.
9. IF a request without valid credentials is sent to the preview endpoint, THEN THE Content_API SHALL respond with 401.

### Requirement 9: Public Home Aggregate

**User Story:** As a visitor, I want the landing page content in one response, so that the public site loads quickly with only published content.

#### Acceptance Criteria

1. WHEN a Visitor sends GET to `/api/public/home/`, THE Content_API SHALL return `site_settings`, `hero`, `about`, `services`, `team_section`, `featured_projects` and `team_preview`.
2. WHEN a Section has never been published or has been unpublished, THE Content_API SHALL return `null` for that Section in the Home_Response.
3. WHEN no Service is published, THE Content_API SHALL return an empty list for `services`.
4. THE Content_API SHALL emit only keys from the Public_Allow_List in the Home_Response, including when stored Published_Data contains extra keys.
5. THE Content_API SHALL return at most 6 `featured_projects`, selected from projects that are public, not archived and featured, ordered newest first.
6. THE Content_API SHALL return at most 6 `team_preview` entries, selected from public profiles of active users, ordered by display order.
7. THE Content_API SHALL serialize `featured_projects` and `team_preview` with the existing public project and public team serializers.
8. THE Content_API SHALL return the Published_Logo as an absolute URL in `site_settings.logo_url`, or null when no Published_Logo exists.
9. THE Content_API SHALL require no authentication for the home endpoint and SHALL ignore invalid or expired Authorization headers.
10. WHEN the Home_Cache is empty, THE Content_Service SHALL build the Home_Response with at most 10 database queries.
11. WHEN the Home_Cache is populated, THE Content_Service SHALL build the Home_Response with at most 4 database queries.

### Requirement 10: Home Cache

**User Story:** As an operator, I want published sections cached with exact invalidation, so that the public endpoint is fast and never shows stale or draft content after a publish.

#### Acceptance Criteria

1. WHERE `CONTENT_HOME_CACHE_SECONDS` is greater than 0, THE Content_Service SHALL store the published section payload in the Home_Cache for that number of seconds.
2. WHERE `CONTENT_HOME_CACHE_SECONDS` is 0, THE Content_Service SHALL build every Home_Response from the database without using the Home_Cache.
3. THE Content_Service SHALL store only published data in the Home_Cache.
4. WHEN a publish, unpublish, publish-all or Service deletion commits, THE Content_Service SHALL delete the Home_Cache entry.
5. WHEN only draft data changes, THE Content_Service SHALL leave the Home_Cache entry unchanged.
6. IF the cache backend raises an error on read, write or delete, THEN THE Content_Service SHALL log the error, treat the read as a miss and continue the request.
7. THE Content_Service SHALL query featured projects and team preview on every request and SHALL NOT store them in the Home_Cache.
8. THE test settings SHALL set `CONTENT_HOME_CACHE_SECONDS` to 0 by default.

### Requirement 11: Admin Overview

**User Story:** As a member, I want dashboard counts and recent activity, so that I can see the state of the site at a glance.

#### Acceptance Criteria

1. WHEN an authenticated active user sends GET to `/api/admin/overview/`, THE Content_API SHALL return the Overview_Response with `members`, `projects`, `content`, `contact_messages`, `recent_profiles` and `recent_projects`.
2. THE Content_Service SHALL report `members` as total, active and public-profile counts.
3. THE Content_Service SHALL report `projects.published` as projects that are public and not archived, `projects.draft` as projects that are not public and not archived, and `projects.archived` as archived projects, so that published, draft and archived sum to `projects.total`.
4. THE Content_Service SHALL report `projects.featured` as the count of featured projects.
5. THE Content_Service SHALL report `content.published`, `content.modified` and `content.unpublished` over the four Sections and all Services, so that the three counts sum to `content.total`.
6. WHEN a Section row does not exist, THE Content_Service SHALL count the Section as `unpublished` in `content`.
7. THE Content_Service SHALL report `contact_messages` as total, unread and notification-failed counts.
8. THE Content_Service SHALL return the 5 most recently updated profiles and the 5 most recently updated projects in `recent_profiles` and `recent_projects`, newest update first.
9. THE Content_Service SHALL omit email addresses, password data and other account fields from the Overview_Response.
10. IF a request without valid credentials is sent to the overview endpoint, THEN THE Content_API SHALL respond with 401.

### Requirement 12: Contact Message Submission

**User Story:** As a visitor, I want to send an inquiry to the team, so that I can ask about services without needing an account.

#### Acceptance Criteria

1. WHEN a Visitor sends a valid Contact_Form with an empty `website` field, THE Content_Service SHALL store exactly one Contact_Message with Notification_Status `pending` and the Content_API SHALL respond with 201 and a fixed thank-you message.
2. THE Content_API SHALL validate `name` as 2 to 100 characters, `email` as a valid address of at most 254 characters, `subject` as optional with at most 150 characters, and `message` as 10 to 5000 characters.
3. IF `name`, `email` or `subject` contains a control character, THEN THE Content_API SHALL respond with 400 and store no Contact_Message.
4. IF `message` contains no letter or digit, THEN THE Content_API SHALL respond with 400 and store no Contact_Message.
5. IF a Contact_Form field fails validation, THEN THE Content_API SHALL respond with 400 and field errors and store no Contact_Message.
6. WHERE the Contact_Form includes `service`, THE Content_API SHALL accept only the id of a published Service.
7. IF `service` references a Service that is unpublished, never published or missing, THEN THE Content_API SHALL respond with 400 and the same error message for all three cases.
8. THE Content_Service SHALL store the client IP address and the user agent truncated to 255 characters with each Contact_Message.
9. THE Content_API SHALL omit the stored id, email, IP address and user agent from the contact response.
10. THE Content_API SHALL require no authentication for the contact endpoint and SHALL ignore invalid or expired Authorization headers.
11. THE Content_API SHALL expose no endpoint that returns IP address or user agent of a Contact_Message.
12. THE Content_API admin site SHALL show `ip_address` as read-only and SHALL disallow adding a Contact_Message.

### Requirement 13: Contact Abuse Protection

**User Story:** As an operator, I want the contact endpoint protected against bots and floods, so that the team inbox stays usable.

#### Acceptance Criteria

1. WHEN a Visitor sends a Contact_Form with a non-empty `website` field, THE Content_Service SHALL store no Contact_Message and send no email.
2. WHEN a Visitor sends a honeypot Contact_Form, THE Content_API SHALL respond with the same status and body as a successful submission.
3. WHEN a client IP sends a third contact request within one minute, THE Content_API SHALL respond with 429 and a `Retry-After` header and store no Contact_Message.
4. WHEN a client IP sends a sixth contact request within one hour, THE Content_API SHALL respond with 429 and a `Retry-After` header and store no Contact_Message.
5. THE Content_API SHALL read the throttle rates `contact` and `contact_burst` from `DEFAULT_THROTTLE_RATES`.
6. THE Contact_Throttle SHALL identify clients with the DRF client identification that honours `NUM_PROXIES`.
7. WHEN a throttled request arrives, THE Content_API SHALL evaluate the Contact_Throttle before field validation.

### Requirement 14: Contact Email Notification

**User Story:** As a team member, I want an email for each inquiry, so that I can reply quickly, and I want no inquiry lost when email fails.

#### Acceptance Criteria

1. WHEN a Contact_Message is stored, THE Content_Service SHALL save the row before it sends the notification email.
2. WHEN the Mail_Backend accepts the email, THE Content_Service SHALL set the Notification_Status to `sent` and set `notified_at`.
3. IF the Mail_Backend raises an error, THEN THE Content_Service SHALL set the Notification_Status to `failed`, store the error text truncated to 255 characters, log the error and still return 201 to the Visitor.
4. IF the Mail_Backend raises an error, THEN THE Content_API SHALL omit the exception details from the response.
5. IF no recipient is configured in `CONTACT_NOTIFICATION_EMAILS` and no published `site_settings.contact_email` exists, THEN THE Content_Service SHALL set the Notification_Status to `skipped`.
6. WHERE `CONTACT_NOTIFICATION_EMAILS` is empty, THE Content_Service SHALL use the published `site_settings.contact_email` as the recipient.
7. THE Content_Service SHALL send the email from `DEFAULT_FROM_EMAIL`, with the Visitor email only in `Reply-To`.
8. THE Content_Service SHALL build the email subject as a single line of at most 200 characters and the body as plain text.
9. WHEN the Notification_Command runs, THE Notification_Command SHALL retry Contact_Messages with Notification_Status `pending` or `failed`, oldest first, up to a configurable limit, and update each Notification_Status.

### Requirement 15: Authorization and Access Control

**User Story:** As a site administrator, I want only authorized users to change what is live, so that the public site is protected from accidental or malicious edits.

#### Acceptance Criteria

1. THE Content_API SHALL require authentication for all `/api/admin/content/` and `/api/admin/overview/` endpoints.
2. WHEN a Member sends a publish, unpublish, publish-all or Service delete request, THE Content_API SHALL respond with 403 and change no data.
3. WHEN a Visitor sends any request to a `/api/admin/` content endpoint, THE Content_API SHALL respond with 401 and change no data.
4. THE Content_API SHALL require `CanPublish` for Section publish, Service publish, Service unpublish, publish-all and Service delete endpoints.
5. THE Content_API SHALL require only authentication for draft edits, Service creation, reorder, logo upload, logo removal and preview.
6. IF a requested Section or Service does not exist, THEN THE Content_API SHALL respond with 404.
7. WHILE a user account is inactive, THE Content_API SHALL deny the user access to all admin content endpoints.

### Requirement 16: Platform Integration, Schema and Test Coverage

**User Story:** As a developer, I want the app wired into the project and covered by automated tests, so that the behaviour in these requirements stays verified.

#### Acceptance Criteria

1. THE Content_API SHALL register the `content` app in `INSTALLED_APPS` and mount the admin URLs under `api/admin/` and the public URLs under `api/public/`.
2. THE Content_API SHALL read `CONTACT_NOTIFICATION_EMAILS`, `CONTENT_HOME_CACHE_SECONDS` and `LOGO_MAX_BYTES` from environment settings and document them in `backend/.env.example`.
3. THE Content_API SHALL commit the initial migration of the `content` app so that `makemigrations --check --dry-run` reports no changes.
4. THE Content_API SHALL declare an explicit serializer and `extend_schema` metadata for every new view so that the OpenAPI generator completes without warnings.
5. THE test suite SHALL cover draft and published separation for each Section and for Services, including sentinel-value leakage checks against the Home_Response.
6. THE test suite SHALL cover publish atomicity, including a publish-all with one invalid Service and a simulated error during a publish transaction.
7. THE test suite SHALL cover Section and Service permissions for Visitors, Members and Publishers.
8. THE test suite SHALL cover contact storage, validation, honeypot, throttling and mail failure.
9. THE test suite SHALL include `hypothesis` property tests for draft isolation, publish copy, draft leakage, schema rejection, service ordering and contact validation, each with at least 25 examples.
10. THE test suite SHALL clear the cache before each test class so that throttle and Home_Cache state does not leak between tests.
11. THE Content_Service SHALL keep each Section and Service Section_Schema as the single definition used for draft validation, publish validation and public serialization.
