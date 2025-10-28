import { Config } from "../models/Config";
import { Item } from "../models/Item";
import { fetchMessageCenterItems } from "../services/messageCenterService";

/**
 * Get all items from Microsoft Graph serviceAnnouncement/messages API, yielding data as it becomes available.
 * @param config - The configuration object containing connector details
 * @param since - Optional date to filter items updated after this date
 */
export async function* getAllItemsFromAPI(
  config: Config,
  since?: Date
): AsyncGenerator<Item> {
  config.context.log(`Fetching items from Microsoft Graph serviceAnnouncement/messages API`);

  try {
    const messageCenterItems = await fetchMessageCenterItems(config, since);
    
    for (const messageCenterItem of messageCenterItems) {
      // Extract roadmap IDs from details if available
      const roadmapIds = messageCenterItem.details
        ?.filter(detail => detail.name === 'RoadmapIds')
        ?.map(detail => detail.value)
        ?.join(',')
        ?.split(',')
        ?.map(id => id.trim())
        ?.filter(id => id) || [];

      // Clean HTML content from body
      const cleanContent = messageCenterItem.body?.content
        ? messageCenterItem.body.content
            .replace(/<[^>]*>/g, ' ') // Remove HTML tags
            .replace(/\s+/g, ' ') // Normalize whitespace
            .trim()
        : '';

      // Create a simple URL for the message (could be enhanced with actual message center URL)
      const messageUrl = `https://admin.microsoft.com/#/MessageCenter/:/messages/${messageCenterItem.id}`;

      // Transform message center item to our internal Item format
      const item: Item = {
        id: messageCenterItem.id,
        title: messageCenterItem.title || '',
        description: cleanContent,
        moreInfoLink: messageUrl,
        status: messageCenterItem.category || 'Unknown',
        lastModified: messageCenterItem.lastModifiedDateTime || '',
        created: messageCenterItem.startDateTime || messageCenterItem.lastModifiedDateTime || '',
        products: [], // Not directly available in message center data
        platforms: [], // Not directly available in message center data
        releasePhase: [], // Not directly available in message center data
        cloudInstances: [], // Not directly available in message center data
        content: `${messageCenterItem.title} - ${cleanContent}`,
        url: messageUrl,
        guid: messageCenterItem.id,
        
        // Additional properties specific to message center
        category: messageCenterItem.category,
        severity: messageCenterItem.severity,
        tags: messageCenterItem.tags || [],
        services: messageCenterItem.services || [],
        isMajorChange: messageCenterItem.isMajorChange || false,
        roadmapIds: roadmapIds,
        messageId: messageCenterItem.id,
        startDateTime: messageCenterItem.startDateTime,
        endDateTime: messageCenterItem.endDateTime,
        lastModifiedDateTime: messageCenterItem.lastModifiedDateTime
      };

      yield item;
    }
  } catch (error) {
    config.context.error(`Failed to fetch message center items: ${error.message}`);
    throw error;
  }
}
