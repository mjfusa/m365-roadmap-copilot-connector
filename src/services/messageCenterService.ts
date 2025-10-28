import { Client } from '@microsoft/microsoft-graph-client';
import { Config } from '../models/Config';
import { MessageCenterItem, MessageCenterResponse } from '../models/MessageCenterItem';
import { getClient } from '../graphClient';

/**
 * Service for fetching message center data from Microsoft Graph API
 */
export class MessageCenterService {
  private graphClient: Client;
  private config: Config;

  constructor(config: Config, graphClient: Client) {
    this.config = config;
    this.graphClient = graphClient;
  }

  /**
   * Fetches message center messages from Microsoft Graph API
   * @param since - Optional date to filter items modified since this date
   * @param top - Number of items to return (default: 1000)
   * @returns Promise<MessageCenterItem[]>
   */
  async fetchMessageCenterItems(since?: Date, top: number = 1000): Promise<MessageCenterItem[]> {
    try {
      this.config.context.log(`Fetching message center data from Microsoft Graph API`);
      
      let requestUrl = `/admin/serviceAnnouncement/messages?$orderby=lastModifiedDateTime desc&$count=true&$top=${top}`;
      
      // Add filter for incremental crawls
      if (since) {
        const isoDate = since.toISOString();
        requestUrl += `&$filter=lastModifiedDateTime ge ${isoDate}`;
        this.config.context.log(`Filtering messages modified since: ${isoDate}`);
      }

      const response: MessageCenterResponse = await this.graphClient
        .api(requestUrl)
        .get();

      this.config.context.log(`Found ${response["@odata.count"]} total items, returning ${response.value.length} items`);
      
      return response.value;

    } catch (error) {
      this.config.context.error(`Error fetching message center data: ${error.message}`);
      throw error;
    }
  }

  /**
   * Fetches a single message center item by ID
   * @param messageId - The ID of the message to fetch
   * @returns Promise<MessageCenterItem>
   */
  async fetchMessageCenterItem(messageId: string): Promise<MessageCenterItem> {
    try {
      this.config.context.log(`Fetching message center item: ${messageId}`);
      
      const response: MessageCenterItem = await this.graphClient
        .api(`/admin/serviceAnnouncement/messages/${messageId}`)
        .get();

      return response;

    } catch (error) {
      this.config.context.error(`Error fetching message center item ${messageId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Gets the count of message center items matching optional filter criteria
   * @param filter - Optional OData filter string
   * @returns Promise<number>
   */
  async getMessageCenterCount(filter?: string): Promise<number> {
    try {
      let requestUrl = `/admin/serviceAnnouncement/messages?$count=true&$top=0`;
      
      if (filter) {
        requestUrl += `&$filter=${encodeURIComponent(filter)}`;
      }

      const response: MessageCenterResponse = await this.graphClient
        .api(requestUrl)
        .get();

      return response["@odata.count"];

    } catch (error) {
      this.config.context.error(`Error getting message center count: ${error.message}`);
      throw error;
    }
  }
}

/**
 * Convenience function to fetch message center items
 * @param config - The configuration object
 * @param since - Optional date to filter items modified since this date
 * @returns Promise<MessageCenterItem[]>
 */
export async function fetchMessageCenterItems(
  config: Config, 
  since?: Date
): Promise<MessageCenterItem[]> {
  const graphClient = getClient();
  const service = new MessageCenterService(config, graphClient);
  return service.fetchMessageCenterItems(since);
}