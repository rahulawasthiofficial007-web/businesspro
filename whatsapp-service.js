// WhatsApp Business API + AI Chatbot Builder
// BusinessHub Pro - Complete WhatsApp Integration System

const axios = require('axios');
const { Pool } = require('pg');

class WhatsAppService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.webhookEndpoints = new Map();
    this.initializeWebhooks();
  }

  // Initialize Webhook Endpoints
  initializeWebhooks() {
    // This would be integrated with your Express app
    console.log('WhatsApp webhooks initialized');
  }

  // Send WhatsApp Message
  async sendMessage(accountId, recipientNumber, messageData) {
    try {
      // Get WhatsApp account configuration
      const account = await this.pool.query(`
        SELECT * FROM whatsapp_accounts 
        WHERE id = $1 AND is_verified = true
      `, [accountId]);

      if (account.rows.length === 0) {
        throw new Error('WhatsApp account not found or not verified');
      }

      const accountData = account.rows[0];
      
      // Check message limit
      if (accountData.messages_sent >= accountData.message_limit) {
        throw new Error('Message limit exceeded');
      }

      let response;
      
      switch (messageData.message_type) {
        case 'text':
          response = await this.sendTextMessage(accountData, recipientNumber, messageData.content);
          break;
        case 'image':
          response = await this.sendImageMessage(accountData, recipientNumber, messageData);
          break;
        case 'document':
          response = await this.sendDocumentMessage(accountData, recipientNumber, messageData);
          break;
        case 'template':
          response = await this.sendTemplateMessage(accountData, recipientNumber, messageData);
          break;
        default:
          throw new Error('Unsupported message type');
      }

      // Update message count
      await this.pool.query(`
        UPDATE whatsapp_accounts 
        SET messages_sent = messages_sent + 1
        WHERE id = $1
      `, [accountId]);

      // Log the message
      await this.logMessage(accountId, {
        contact_id: await this.getContactIdByPhone(recipientNumber),
        message_type: messageData.message_type,
        content: messageData.content,
        direction: 'outbound',
        status: 'sent',
        external_message_id: response.messages[0].id
      });

      return {
        success: true,
        message_id: response.messages[0].id,
        status: response.messages[0].status
      };
    } catch (error) {
      console.error('WhatsApp message send error:', error);
      throw error;
    }
  }

  // Send Text Message
  async sendTextMessage(accountData, recipientNumber, content) {
    const url = `https://graph.facebook.com/v18.0/${accountData.phone_number_id}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: recipientNumber,
      type: 'text',
      text: {
        body: content
      }
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${accountData.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }

  // Send Image Message
  async sendImageMessage(accountData, recipientNumber, messageData) {
    const url = `https://graph.facebook.com/v18.0/${accountData.phone_number_id}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: recipientNumber,
      type: 'image',
      image: {
        link: messageData.media_url,
        caption: messageData.content
      }
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${accountData.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }

  // Send Document Message
  async sendDocumentMessage(accountData, recipientNumber, messageData) {
    const url = `https://graph.facebook.com/v18.0/${accountData.phone_number_id}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: recipientNumber,
      type: 'document',
      document: {
        link: messageData.media_url,
        filename: messageData.filename || 'document',
        caption: messageData.content
      }
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${accountData.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }

  // Send Template Message
  async sendTemplateMessage(accountData, recipientNumber, messageData) {
    const url = `https://graph.facebook.com/v18.0/${accountData.phone_number_id}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: recipientNumber,
      type: 'template',
      template: {
        name: messageData.template_name,
        language: {
          code: messageData.language || 'en'
        },
        components: messageData.components || []
      }
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${accountData.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }

  // Process Incoming Webhook
  async processWebhook(webhookData) {
    try {
      if (webhookData.object === 'whatsapp_business_account') {
        for (const entry of webhookData.entry) {
          for (const change of entry.changes) {
            if (change.field === 'messages') {
              await this.processIncomingMessage(change.value);
            }
          }
        }
      }

      return { status: 'processed' };
    } catch (error) {
      console.error('Webhook processing error:', error);
      throw error;
    }
  }

  // Process Incoming Message
  async processIncomingMessage(messageData) {
    try {
      const message = messageData.messages[0];
      const senderNumber = message.from;
      
      // Get or create contact
      const contactId = await this.getOrCreateContact(senderNumber, messageData.contacts);
      
      // Log the incoming message
      await this.logMessage(null, {
        contact_id: contactId,
        message_type: message.type,
        content: this.extractMessageContent(message),
        direction: 'inbound',
        status: 'received',
        external_message_id: message.id
      });

      // Check if there's an active chatbot
      const chatbot = await this.getActiveChatbot(senderNumber);
      if (chatbot) {
        await this.processChatbotMessage(chatbot, message, contactId);
      }

      return { processed: true };
    } catch (error) {
      console.error('Incoming message processing error:', error);
      throw error;
    }
  }

  // AI Chatbot Builder
  class AIChatbotBuilder {
    constructor(whatsappService) {
      this.whatsappService = whatsappService;
      this.nlpProcessor = new NLPProcessor();
    }

    // Create Chatbot
    async createChatbot(userId, chatbotData) {
      try {
        const { name, description, flow_json, welcome_message } = chatbotData;
        
        const result = await this.whatsappService.pool.query(`
          INSERT INTO whatsapp_chatbots 
          (user_id, name, description, flow_json, welcome_message, is_active)
          VALUES ($1, $2, $3, $4, $5, true)
          RETURNING *
        `, [userId, name, description, JSON.stringify(flow_json), welcome_message]);

        return result.rows[0];
      } catch (error) {
        console.error('Chatbot creation error:', error);
        throw error;
      }
    }

    // Process Chatbot Message
    async processMessage(chatbot, message, contactId) {
      try {
        const flow = JSON.parse(chatbot.flow_json);
        const userMessage = this.extractMessageText(message);
        
        // Use NLP to understand intent
        const intent = await this.nlpProcessor.processIntent(userMessage);
        
        // Find matching node in flow
        const currentNode = this.findCurrentNode(flow, intent, contactId);
        
        if (currentNode) {
          // Execute node actions
          await this.executeNodeActions(chatbot, currentNode, message, contactId);
          
          // Update conversation state
          await this.updateConversationState(contactId, currentNode.id);
        } else {
          // Send fallback response
          await this.sendFallbackResponse(chatbot, message, contactId);
        }
      } catch (error) {
        console.error('Chatbot message processing error:', error);
      }
    }

    // Execute Node Actions
    async executeNodeActions(chatbot, node, message, contactId) {
      try {
        for (const action of node.actions) {
          await this.executeAction(chatbot, action, message, contactId);
        }
      } catch (error) {
        console.error('Node action execution error:', error);
      }
    }

    // Execute Individual Action
    async executeAction(chatbot, action, message, contactId) {
      switch (action.type) {
        case 'send_message':
          await this.executeSendMessageAction(chatbot, action, contactId);
          break;
        case 'add_tag':
          await this.executeAddTagAction(action, contactId);
          break;
        case 'webhook':
          await this.executeWebhookAction(action, message, contactId);
          break;
        case 'ai_response':
          await this.executeAIResponseAction(chatbot, action, message, contactId);
          break;
        case 'human_handoff':
          await this.executeHumanHandoffAction(action, contactId);
          break;
        default:
          console.warn(`Unknown chatbot action type: ${action.type}`);
      }
    }

    // Execute Send Message Action
    async executeSendMessageAction(chatbot, action, contactId) {
      try {
        const contact = await this.whatsappService.pool.query(`
          SELECT phone FROM crm_contacts WHERE id = $1
        `, [contactId]);

        if (contact.rows.length > 0) {
          await this.whatsappService.sendMessage(
            chatbot.account_id,
            contact.rows[0].phone,
            {
              message_type: 'text',
              content: action.message
            }
          );
        }
      } catch (error) {
        console.error('Send message action error:', error);
      }
    }

    // Execute AI Response Action
    async executeAIResponseAction(chatbot, action, message, contactId) {
      try {
        const userMessage = this.extractMessageText(message);
        const aiResponse = await this.nlpProcessor.generateResponse(
          userMessage,
          action.context || '',
          action.personality || 'professional'
        );

        const contact = await this.whatsappService.pool.query(`
          SELECT phone FROM crm_contacts WHERE id = $1
        `, [contactId]);

        if (contact.rows.length > 0) {
          await this.whatsappService.sendMessage(
            chatbot.account_id,
            contact.rows[0].phone,
            {
              message_type: 'text',
              content: aiResponse
            }
          );
        }
      } catch (error) {
        console.error('AI response action error:', error);
      }
    }

    // Execute Human Handoff Action
    async executeHumanHandoffAction(action, contactId) {
      try {
        // Notify human agents
        await this.notifyHumanAgents(action.agent_group, contactId);
        
        // Update contact status
        await this.whatsappService.pool.query(`
          UPDATE crm_contacts 
          SET status = 'human_handoff', last_activity = CURRENT_TIMESTAMP
          WHERE id = $1
        `, [contactId]);
      } catch (error) {
        console.error('Human handoff action error:', error);
      }
    }

    // Find Current Node in Flow
    findCurrentNode(flow, intent, contactId) {
      // Get conversation state
      const currentState = this.getConversationState(contactId);
      
      // Find matching node based on intent and current state
      for (const node of flow.nodes) {
        if (this.nodeMatches(node, intent, currentState)) {
          return node;
        }
      }
      
      return null;
    }

    // Node Matching Logic
    nodeMatches(node, intent, currentState) {
      // Check if node is the starting node
      if (node.type === 'start' && !currentState) {
        return true;
      }
      
      // Check intent matching
      if (node.triggers && node.triggers.length > 0) {
        return node.triggers.some(trigger => 
          this.intentMatchesTrigger(intent, trigger)
        );
      }
      
      // Check state transition
      if (currentState && node.from_state === currentState) {
        return true;
      }
      
      return false;
    }

    // Intent Matching
    intentMatchesTrigger(intent, trigger) {
      switch (trigger.type) {
        case 'keyword':
          return intent.keywords && intent.keywords.some(keyword => 
            keyword.toLowerCase().includes(trigger.value.toLowerCase())
          );
        case 'intent':
          return intent.intent === trigger.value;
        case 'regex':
          return new RegExp(trigger.pattern).test(intent.text);
        default:
          return false;
      }
    }
  }

  // NLP Processor for AI Chatbot
  class NLPProcessor {
    constructor() {
      this.intents = this.loadIntents();
      this.entities = this.loadEntities();
    }

    // Load Intents
    loadIntents() {
      return {
        greeting: {
          keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
          responses: ['Hello! How can I help you today?', 'Hi there! What can I do for you?']
        },
        goodbye: {
          keywords: ['bye', 'goodbye', 'see you', 'farewell'],
          responses: ['Goodbye! Have a great day!', 'See you later!']
        },
        help: {
          keywords: ['help', 'assist', 'support', 'what can you do'],
          responses: ['I can help you with information about our products, services, and support. What specifically would you like to know?']
        },
        pricing: {
          keywords: ['price', 'cost', 'pricing', 'how much'],
          responses: ['I can help you with pricing information. Which product or service are you interested in?']
        },
        contact: {
          keywords: ['contact', 'phone', 'email', 'address'],
          responses: ['You can reach us at support@businesshub.pro or call +1-234-567-8900.']
        },
        appointment: {
          keywords: ['appointment', 'schedule', 'book', 'meeting'],
          responses: ['I can help you schedule an appointment. What type of meeting would you like to book?']
        },
        complaint: {
          keywords: ['complaint', 'issue', 'problem', 'not working'],
          responses: ['I understand you have an issue. Let me connect you with our support team right away.']
        },
        product_info: {
          keywords: ['product', 'features', 'specifications', 'details'],
          responses: ['I can provide detailed information about our products. Which product are you interested in?']
        }
      };
    }

    // Process Intent
    async processIntent(text) {
      const processedText = text.toLowerCase().trim();
      
      // Find matching intent
      for (const [intentName, intentData] of Object.entries(this.intents)) {
        if (intentData.keywords.some(keyword => 
          processedText.includes(keyword.toLowerCase())
        )) {
          return {
            intent: intentName,
            confidence: 0.8,
            keywords: intentData.keywords.filter(keyword => 
              processedText.includes(keyword.toLowerCase())
            ),
            text: text
          };
        }
      }
      
      // Default to unknown intent
      return {
        intent: 'unknown',
        confidence: 0.1,
        keywords: [],
        text: text
      };
    }

    // Generate AI Response
    async generateResponse(userMessage, context = '', personality = 'professional') {
      try {
        // Process intent
        const intent = await this.processIntent(userMessage);
        
        // Get response based on intent
        if (intent.intent !== 'unknown' && this.intents[intent.intent]) {
          const responses = this.intents[intent.intent].responses;
          return responses[Math.floor(Math.random() * responses.length)];
        }
        
        // Generate contextual response
        return this.generateContextualResponse(userMessage, context, personality);
      } catch (error) {
        console.error('AI response generation error:', error);
        return 'I apologize, but I\'m having trouble understanding. Could you please rephrase your message?';
      }
    }

    // Generate Contextual Response
    generateContextualResponse(userMessage, context, personality) {
      const responses = {
        professional: [
          'Thank you for your message. I\'m here to help you with information about our services.',
          'I appreciate your inquiry. Let me assist you with what you need.',
          'I understand you\'re looking for information. How can I best help you today?'
        ],
        friendly: [
          'Hey there! Thanks for reaching out. I\'m excited to help you!',
          'Hi! I\'m here and ready to assist you with whatever you need!',
          'Hello! Great to hear from you. What can I help you with today?'
        ],
        casual: [
          'Hey! What\'s up? How can I help you out?',
          'Hi there! What can I do for you today?',
          'Hey! Thanks for messaging. What are you looking for?'
        ]
      };
      
      const personalityResponses = responses[personality] || responses.professional;
      return personalityResponses[Math.floor(Math.random() * personalityResponses.length)];
    }
  }

  // Get Contact ID by Phone
  async getContactIdByPhone(phoneNumber) {
    try {
      const result = await this.pool.query(`
        SELECT id FROM crm_contacts WHERE phone = $1
      `, [phoneNumber]);

      return result.rows.length > 0 ? result.rows[0].id : null;
    } catch (error) {
      console.error('Get contact ID error:', error);
      return null;
    }
  }

  // Get or Create Contact
  async getOrCreateContact(phoneNumber, contactData = []) {
    try {
      // Check if contact exists
      let result = await this.pool.query(`
        SELECT id FROM crm_contacts WHERE phone = $1
      `, [phoneNumber]);

      if (result.rows.length > 0) {
        return result.rows[0].id;
      }

      // Create new contact
      if (contactData.length > 0) {
        const contact = contactData[0];
        result = await this.pool.query(`
          INSERT INTO crm_contacts 
          (phone, first_name, last_name, email, source, status)
          VALUES ($1, $2, $3, $4, 'whatsapp', 'new')
          RETURNING id
        `, [
          phoneNumber,
          contact.name?.first_name || '',
          contact.name?.last_name || '',
          contact.emails?.[0]?.address || ''
        ]);
      } else {
        result = await this.pool.query(`
          INSERT INTO crm_contacts 
          (phone, source, status)
          VALUES ($1, 'whatsapp', 'new')
          RETURNING id
        `, [phoneNumber]);
      }

      return result.rows[0].id;
    } catch (error) {
      console.error('Get or create contact error:', error);
      throw error;
    }
  }

  // Extract Message Content
  extractMessageContent(message) {
    switch (message.type) {
      case 'text':
        return message.text.body;
      case 'image':
        return `[Image: ${message.image.caption || 'No caption'}]`;
      case 'document':
        return `[Document: ${message.document.filename || 'No filename'}]`;
      case 'audio':
        return '[Audio message]';
      case 'video':
        return '[Video message]';
      default:
        return '[Unsupported message type]';
    }
  }

  // Extract Message Text
  extractMessageText(message) {
    return message.type === 'text' ? message.text.body : '';
  }

  // Log Message
  async logMessage(accountId, messageData) {
    try {
      await this.pool.query(`
        INSERT INTO whatsapp_messages 
        (account_id, contact_id, message_type, content, direction, status, external_message_id, sent_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        accountId,
        messageData.contact_id,
        messageData.message_type,
        messageData.content,
        messageData.direction,
        messageData.status,
        messageData.external_message_id,
        new Date()
      ]);
    } catch (error) {
      console.error('Message logging error:', error);
    }
  }

  // Get Active Chatbot
  async getActiveChatbot(phoneNumber) {
    try {
      const result = await this.pool.query(`
        SELECT wc.* FROM whatsapp_chatbots wc
        JOIN whatsapp_accounts wa ON wc.user_id = wa.user_id
        WHERE wc.is_active = true AND wa.is_verified = true
        ORDER BY wc.created_at DESC
        LIMIT 1
      `);

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error('Get active chatbot error:', error);
      return null;
    }
  }

  // Process Chatbot Message
  async processChatbotMessage(chatbot, message, contactId) {
    const chatbotBuilder = new this.AIChatbotBuilder(this);
    await chatbotBuilder.processMessage(chatbot, message, contactId);
  }

  // Get Conversation State
  getConversationState(contactId) {
    // This would typically be stored in Redis or a cache
    // For now, returning null
    return null;
  }

  // Update Conversation State
  async updateConversationState(contactId, nodeId) {
    // This would typically update Redis or a cache
    console.log(`Updated conversation state for contact ${contactId} to node ${nodeId}`);
  }

  // Notify Human Agents
  async notifyHumanAgents(agentGroup, contactId) {
    try {
      // Get contact details
      const contact = await this.pool.query(`
        SELECT * FROM crm_contacts WHERE id = $1
      `, [contactId]);

      // Send notification to agents (implementation depends on your notification system)
      console.log(`Notifying agent group ${agentGroup} about contact ${contactId}`);
      
      // This could send email, SMS, or in-app notification
    } catch (error) {
      console.error('Notify human agents error:', error);
    }
  }

  // Send Fallback Response
  async sendFallbackResponse(chatbot, message, contactId) {
    try {
      const contact = await this.pool.query(`
        SELECT phone FROM crm_contacts WHERE id = $1
      `, [contactId]);

      if (contact.rows.length > 0) {
        await this.sendMessage(
          chatbot.account_id,
          contact.rows[0].phone,
          {
            message_type: 'text',
            content: chatbot.welcome_message || 'I apologize, but I\'m having trouble understanding. Let me connect you with a human agent.'
          }
        );
      }
    } catch (error) {
      console.error('Fallback response error:', error);
    }
  }
}

module.exports = WhatsAppService;