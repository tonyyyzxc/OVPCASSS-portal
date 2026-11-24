import { google } from "googleapis";

const CALENDAR_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.events",
];

export function isGoogleCalendarConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_CALENDAR_REDIRECT_URI,
  );
}

export function calendarOAuthClient() {
  if (!isGoogleCalendarConfigured()) {
    throw new Error("Google Calendar OAuth is not configured");
  }

  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALENDAR_REDIRECT_URI,
  );
}

export function getCalendarAuthorizationUrl(state) {
  return calendarOAuthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "select_account consent",
    scope: CALENDAR_SCOPES,
    state,
  });
}

export function calendarClient(refreshToken) {
  const auth = calendarOAuthClient();
  auth.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: "v3", auth });
}

export async function getCalendarAccountEmail(auth) {
  const profile = await google.oauth2({ version: "v2", auth }).userinfo.get();
  return profile.data.email;
}

function toGoogleEvent(event) {
  const details = [
    event.description,
    `Office: ${event.category}`,
    event.tags?.length ? `Tags: ${event.tags.join(", ")}` : "",
    event.createdByName ? `Created by: ${event.createdByName}` : "",
  ].filter(Boolean);

  return {
    summary: event.title,
    description: details.join("\n\n"),
    start: { dateTime: new Date(event.startTime).toISOString() },
    end: { dateTime: new Date(event.endTime).toISOString() },
    extendedProperties: {
      private: { ovpcasssScheduleEventId: String(event._id) },
    },
  };
}

export async function syncScheduleEvent(event, calendar) {
  const requestBody = toGoogleEvent(event);

  if (event.googleEventId) {
    try {
      const response = await calendar.events.update({
        calendarId: "primary",
        eventId: event.googleEventId,
        requestBody,
      });
      return { id: response.data.id, action: "updated" };
    } catch (error) {
      if (error.code !== 404 && error.response?.status !== 404) throw error;
    }
  }

  const response = await calendar.events.insert({
    calendarId: "primary",
    requestBody,
  });
  return { id: response.data.id, action: "created" };
}

export async function deleteGoogleScheduleEvent(event, calendar) {
  if (!event.googleEventId) return;

  try {
    await calendar.events.delete({
      calendarId: "primary",
      eventId: event.googleEventId,
    });
  } catch (error) {
    if (error.code !== 404 && error.response?.status !== 404) throw error;
  }
}
