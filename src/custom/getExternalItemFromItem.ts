import { Item } from "../models/Item";
import { ExternalConnectors } from "@microsoft/microsoft-graph-types";
import { getAclFromITem } from "./getAclFromItem";

// [Customization point]
// If there is additional logic to transform the item, you can add it here
// This function is used to transform the JSON item into a format that can be ingested by the Graph API.
// The item is transformed into an ExternalItem object that can be ingested by the Graph API.
// The ExternalItem object is used to represent the item in the Graph API.
// See the Graph API documentation to understand the structure of the ExternalItem object and how to convert the item into it.
// https://learn.microsoft.com/en-us/graph/api/resources/connectors-api-overview?view=graph-rest-1.0
// https://learn.microsoft.com/en-us/graph/api/externalconnectors-externalconnection-put-items?view=graph-rest-1.0

/**
 * Transform internal Item to Microsoft Graph ExternalItem format
 * @param item - The item to transform (roadmap or message center)
 * @returns ExternalItem formatted for Graph API
 */
export function getExternalItemFromItem(item: Item): ExternalConnectors.ExternalItem {
  const properties: any = {
    "title@odata.type": "String",
    title: item.title,
    "content@odata.type": "String", 
    content: item.description,
    "url@odata.type": "String",
    url: item.url,
  };

  // Add message center specific properties if they exist
  if (item.category) {
    properties["category@odata.type"] = "String";
    properties.category = item.category;
  }
  
  if (item.severity) {
    properties["severity@odata.type"] = "String";
    properties.severity = item.severity;
  }
  
  if (item.tags && item.tags.length > 0) {
    properties["tags@odata.type"] = "Collection(String)";
    properties.tags = item.tags;
  }
  
  if (item.services && item.services.length > 0) {
    properties["services@odata.type"] = "Collection(String)";
    properties.services = item.services;
  }
  
  if (item.isMajorChange !== undefined) {
    properties["isMajorChange@odata.type"] = "Boolean";
    properties.isMajorChange = item.isMajorChange;
  }
  
  if (item.roadmapIds && item.roadmapIds.length > 0) {
    properties["roadmapIds@odata.type"] = "Collection(String)";
    properties.roadmapIds = item.roadmapIds;
  }
  
  if (item.messageId) {
    properties["messageId@odata.type"] = "String";
    properties.messageId = item.messageId;
  }
  
  if (item.startDateTime) {
    properties.startDateTime = item.startDateTime;
  }
  
  if (item.endDateTime) {
    properties.endDateTime = item.endDateTime;
  }
  
  if (item.lastModifiedDateTime) {
    properties.lastModifiedDateTime = item.lastModifiedDateTime;
  }

  return {
    id: item.id,
    properties: properties,
    content: {
      value: item.content,
      type: "text",
    },
    acl: getAclFromITem(item),
  } as ExternalConnectors.ExternalItem;
}
