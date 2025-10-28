/**
 * Represents a message center item from the Microsoft Graph serviceAnnouncement API.
 * This matches the structure returned by the /admin/serviceAnnouncement/messages endpoint.
 */
export interface MessageCenterItem {
  id: string;
  title: string;
  body: {
    contentType: "html" | "text";
    content: string;
  };
  startDateTime?: string;
  endDateTime?: string;
  lastModifiedDateTime: string;
  category: "stayInformed" | "planForChange" | "preventOrFixIssue";
  severity: "normal" | "high" | "critical";
  tags: string[];
  isMajorChange: boolean;
  actionRequiredByDateTime?: string;
  services: string[];
  hasAttachments: boolean;
  details?: Array<{
    name: string;
    value: string;
  }>;
  viewPoint?: {
    isRead: boolean;
    isArchived: boolean;
    isFavorited: boolean;
  };
}

/**
 * Response structure from the Microsoft Graph serviceAnnouncement/messages endpoint
 */
export interface MessageCenterResponse {
  "@odata.context": string;
  "@odata.count": number;
  value: MessageCenterItem[];
}