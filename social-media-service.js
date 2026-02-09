// Social Media Integration Service
// BusinessHub Pro - Complete Social Media Management (Facebook, Instagram, Google)

const axios = require('axios');
const { Pool } = require('pg');

class SocialMediaService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.platforms = {
      facebook: {
        apiBaseUrl: 'https://graph.facebook.com/v18.0',
        permissions: ['pages_read_engagement', 'pages_manage_posts', 'pages_manage_engagement', 'instagram_basic', 'instagram_content_publish']
      },
      instagram: {
        apiBaseUrl: 'https://graph.facebook.com/v18.0',
        permissions: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_comments']
      },
      google: {
        apiBaseUrl: 'https://www.googleapis.com',
        scopes: ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/youtube.upload']
      }
    };
  }

  // Connect Social Media Account
  async connectAccount(userId, platformData) {
    try {
      const { platform, auth_code, redirect_uri } = platformData;
      
      let integrationData;
      
      switch (platform) {
        case 'facebook':
          integrationData = await this.connectFacebook(auth_code, redirect_uri);
          break;
        case 'instagram':
          integrationData = await this.connectInstagram(auth_code, redirect_uri);
          break;
        case 'google':
          integrationData = await this.connectGoogle(auth_code, redirect_uri);
          break;
        default:
          throw new Error('Unsupported platform');
      }

      // Save integration to database
      const result = await this.pool.query(`
        INSERT INTO social_integrations 
        (user_id, platform, account_id, account_name, access_token, refresh_token, token_expires_at, permissions, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
        RETURNING *
      `, [
        userId,
        platform,
        integrationData.account_id,
        integrationData.account_name,
        integrationData.access_token,
        integrationData.refresh_token,
        integrationData.expires_at,
        JSON.stringify(integrationData.permissions || [])
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Social media connection error:', error);
      throw error;
    }
  }

  // Connect Facebook
  async connectFacebook(authCode, redirectUri) {
    try {
      const response = await axios.post('https://graph.facebook.com/v18.0/oauth/access_token', null, {
        params: {
          client_id: process.env.FACEBOOK_APP_ID,
          client_secret: process.env.FACEBOOK_APP_SECRET,
          redirect_uri: redirectUri,
          code: authCode
        }
      });

      const { access_token, expires_in } = response.data;
      
      // Get user pages
      const pagesResponse = await axios.get(`${this.platforms.facebook.apiBaseUrl}/me/accounts`, {
        params: { access_token }
      });

      const pages = pagesResponse.data.data;
      
      return {
        account_id: pages[0]?.id || 'unknown',
        account_name: pages[0]?.name || 'Facebook Account',
        access_token: access_token,
        expires_at: new Date(Date.now() + expires_in * 1000),
        permissions: this.platforms.facebook.permissions,
        pages: pages
      };
    } catch (error) {
      console.error('Facebook connection error:', error);
      throw error;
    }
  }

  // Connect Instagram
  async connectInstagram(authCode, redirectUri) {
    try {
      const response = await axios.post('https://graph.facebook.com/v18.0/oauth/access_token', null, {
        params: {
          client_id: process.env.FACEBOOK_APP_ID,
          client_secret: process.env.FACEBOOK_APP_SECRET,
          redirect_uri: redirectUri,
          code: authCode
        }
      });

      const { access_token, expires_in } = response.data;
      
      // Get Instagram business account
      const igResponse = await axios.get(`${this.platforms.instagram.apiBaseUrl}/me`, {
        params: {
          access_token,
          fields: 'instagram_business_account'
        }
      });

      const igAccountId = igResponse.data.instagram_business_account?.id;
      
      if (!igAccountId) {
        throw new Error('No Instagram business account found');
      }

      // Get Instagram account details
      const accountResponse = await axios.get(`${this.platforms.instagram.apiBaseUrl}/${igAccountId}`, {
        params: {
          access_token,
          fields: 'id,username,account_type,media_count,followers_count'
        }
      });

      const accountData = accountResponse.data;
      
      return {
        account_id: accountData.id,
        account_name: `@${accountData.username}`,
        access_token: access_token,
        expires_at: new Date(Date.now() + expires_in * 1000),
        permissions: this.platforms.instagram.permissions,
        account_type: accountData.account_type,
        followers_count: accountData.followers_count,
        media_count: accountData.media_count
      };
    } catch (error) {
      console.error('Instagram connection error:', error);
      throw error;
    }
  }

  // Connect Google
  async connectGoogle(authCode, redirectUri) {
    try {
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code: authCode
      });

      const { access_token, refresh_token, expires_in } = response.data;
      
      // Get YouTube channel info
      const channelResponse = await axios.get(`${this.platforms.google.apiBaseUrl}/youtube/v3/channels`, {
        params: {
          access_token,
          part: 'snippet,statistics',
          mine: true
        }
      });

      const channel = channelResponse.data.items[0];
      
      return {
        account_id: channel.id,
        account_name: channel.snippet.title,
        access_token: access_token,
        refresh_token: refresh_token,
        expires_at: new Date(Date.now() + expires_in * 1000),
        permissions: this.platforms.google.scopes,
        subscriber_count: channel.statistics.subscriberCount,
        video_count: channel.statistics.videoCount
      };
    } catch (error) {
      console.error('Google connection error:', error);
      throw error;
    }
  }

  // Post to Facebook
  async postToFacebook(userId, postData) {
    try {
      const integration = await this.getSocialIntegration(userId, 'facebook');
      
      const { message, link, image_url, page_id } = postData;
      
      let postType = 'feed';
      let postParams = {
        message: message,
        access_token: integration.access_token
      };

      if (link) {
        postParams.link = link;
      }

      if (image_url) {
        postParams.url = image_url;
        postType = 'photos';
      }

      const response = await axios.post(
        `${this.platforms.facebook.apiBaseUrl}/${page_id}/${postType}`,
        null,
        { params: postParams }
      );

      // Log post
      await this.logSocialPost(userId, 'facebook', response.data, postData);

      return {
        success: true,
        post_id: response.data.id,
        platform: 'facebook'
      };
    } catch (error) {
      console.error('Facebook post error:', error);
      throw error;
    }
  }

  // Post to Instagram
  async postToInstagram(userId, postData) {
    try {
      const integration = await this.getSocialIntegration(userId, 'instagram');
      
      const { caption, image_url, media_type } = postData;
      
      // First create media container
      const containerResponse = await axios.post(
        `${this.platforms.instagram.apiBaseUrl}/${integration.account_id}/media`,
        null,
        {
          params: {
            image_url: image_url,
            caption: caption,
            media_type: media_type || 'IMAGE',
            access_token: integration.access_token
          }
        }
      );

      const containerId = containerResponse.data.id;
      
      // Wait for processing and publish
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const publishResponse = await axios.post(
        `${this.platforms.instagram.apiBaseUrl}/${integration.account_id}/media_publish`,
        {
          creation_id: containerId,
          access_token: integration.access_token
        }
      );

      // Log post
      await this.logSocialPost(userId, 'instagram', publishResponse.data, postData);

      return {
        success: true,
        post_id: publishResponse.data.id,
        platform: 'instagram'
      };
    } catch (error) {
      console.error('Instagram post error:', error);
      throw error;
    }
  }

  // Post to YouTube
  async postToYouTube(userId, postData) {
    try {
      const integration = await this.getSocialIntegration(userId, 'google');
      
      const { title, description, video_file, tags, category_id } = postData;
      
      // Upload video
      const formData = new FormData();
      formData.append('snippet', JSON.stringify({
        title: title,
        description: description,
        tags: tags || [],
        categoryId: category_id || '22'
      }));
      formData.append('status', JSON.stringify({
        privacyStatus: 'public',
        publishAt: null
      }));
      formData.append('media', video_file);

      const response = await axios.post(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        formData,
        {
          headers: {
            'Authorization': `Bearer ${integration.access_token}`,
            'Content-Type': 'multipart/form-data'
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );

      // Log post
      await this.logSocialPost(userId, 'youtube', response.data, postData);

      return {
        success: true,
        video_id: response.data.id,
        platform: 'youtube'
      };
    } catch (error) {
      console.error('YouTube post error:', error);
      throw error;
    }
  }

  // Get Social Media Analytics
  async getSocialAnalytics(userId, platform, dateRange = '30') {
    try {
      const days = parseInt(dateRange);
      const integration = await this.getSocialIntegration(userId, platform);
      
      let analytics;
      
      switch (platform) {
        case 'facebook':
          analytics = await this.getFacebookAnalytics(integration, days);
          break;
        case 'instagram':
          analytics = await this.getInstagramAnalytics(integration, days);
          break;
        case 'google':
          analytics = await this.getYouTubeAnalytics(integration, days);
          break;
        default:
          throw new Error('Unsupported platform');
      }

      return analytics;
    } catch (error) {
      console.error('Social analytics error:', error);
      throw error;
    }
  }

  // Get Facebook Analytics
  async getFacebookAnalytics(integration, days) {
    try {
      // Get page insights
      const insightsResponse = await axios.get(
        `${this.platforms.facebook.apiBaseUrl}/${integration.account_id}/insights`,
        {
          params: {
            access_token: integration.access_token,
            metric: 'page_views_total,page_impressions_unique,page_fan_adds,page_post_engagements',
            period: 'day',
            since: Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60),
            until: Math.floor(Date.now() / 1000)
          }
        }
      );

      // Get page posts performance
      const postsResponse = await axios.get(
        `${this.platforms.facebook.apiBaseUrl}/${integration.account_id}/posts`,
        {
          params: {
            access_token: integration.access_token,
            fields: 'id,message,created_time,likes.summary(true),comments.summary(true),shares',
            limit: 25
          }
        }
      );

      return {
        insights: insightsResponse.data,
        posts: postsResponse.data,
        platform: 'facebook'
      };
    } catch (error) {
      console.error('Facebook analytics error:', error);
      throw error;
    }
  }

  // Get Instagram Analytics
  async getInstagramAnalytics(integration, days) {
    try {
      // Get account insights
      const insightsResponse = await axios.get(
        `${this.platforms.instagram.apiBaseUrl}/${integration.account_id}/insights`,
        {
          params: {
            access_token: integration.access_token,
            metric: 'impressions,reach,website_clicks',
            period: 'day',
            since: Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60),
            until: Math.floor(Date.now() / 1000)
          }
        }
      );

      // Get recent media
      const mediaResponse = await axios.get(
        `${this.platforms.instagram.apiBaseUrl}/${integration.account_id}/media`,
        {
          params: {
            access_token: integration.access_token,
            fields: 'id,media_type,media_url,permalink,like_count,comments_count',
            limit: 25
          }
        }
      );

      return {
        insights: insightsResponse.data,
        media: mediaResponse.data,
        platform: 'instagram'
      };
    } catch (error) {
      console.error('Instagram analytics error:', error);
      throw error;
    }
  }

  // Get YouTube Analytics
  async getYouTubeAnalytics(integration, days) {
    try {
      // Get channel statistics
      const statsResponse = await axios.get(
        `${this.platforms.google.apiBaseUrl}/youtube/v3/channels`,
        {
          params: {
            access_token: integration.access_token,
            part: 'statistics,snippet',
            id: integration.account_id
          }
        }
      );

      // Get recent videos
      const videosResponse = await axios.get(
        `${this.platforms.google.apiBaseUrl}/youtube/v3/search`,
        {
          params: {
            access_token: integration.access_token,
            part: 'snippet',
            channelId: integration.account_id,
            maxResults: 25,
            order: 'date',
            type: 'video'
          }
        }
      );

      // Get video details with statistics
      const videoIds = videosResponse.data.items.map(item => item.id.videoId).join(',');
      const videoStatsResponse = await axios.get(
        `${this.platforms.google.apiBaseUrl}/youtube/v3/videos`,
        {
          params: {
            access_token: integration.access_token,
            part: 'statistics,snippet',
            id: videoIds
          }
        }
      );

      return {
        channel_stats: statsResponse.data,
        videos: videoStatsResponse.data,
        platform: 'youtube'
      };
    } catch (error) {
      console.error('YouTube analytics error:', error);
      throw error;
    }
  }

  // Schedule Social Media Post
  async schedulePost(userId, postData) {
    try {
      const { platform, content, scheduled_at } = postData;
      
      const result = await this.pool.query(`
        INSERT INTO social_scheduled_posts 
        (user_id, platform, content, scheduled_at, status, created_at)
        VALUES ($1, $2, $3, $4, 'scheduled', CURRENT_TIMESTAMP)
        RETURNING *
      `, [userId, platform, JSON.stringify(content), scheduled_at]);

      return result.rows[0];
    } catch (error) {
      console.error('Schedule post error:', error);
      throw error;
    }
  }

  // Process Scheduled Posts
  async processScheduledPosts() {
    try {
      const scheduledPosts = await this.pool.query(`
        SELECT ssp.*, si.access_token, si.account_id
        FROM social_scheduled_posts ssp
        JOIN social_integrations si ON ssp.user_id = si.user_id AND ssp.platform = si.platform
        WHERE ssp.status = 'scheduled' 
        AND ssp.scheduled_at <= CURRENT_TIMESTAMP
        AND si.is_active = true
        ORDER BY ssp.scheduled_at ASC
      `);

      for (const post of scheduledPosts.rows) {
        try {
          const content = JSON.parse(post.content);
          let result;

          switch (post.platform) {
            case 'facebook':
              result = await this.postToFacebook(post.user_id, {
                ...content,
                page_id: post.account_id
              });
              break;
            case 'instagram':
              result = await this.postToInstagram(post.user_id, content);
              break;
            case 'youtube':
              result = await this.postToYouTube(post.user_id, content);
              break;
          }

          if (result && result.success) {
            await this.pool.query(`
              UPDATE social_scheduled_posts 
              SET status = 'posted', posted_at = CURRENT_TIMESTAMP, external_post_id = $1
              WHERE id = $2
            `, [result.post_id || result.video_id, post.id]);
          }
        } catch (error) {
          console.error(`Error processing scheduled post ${post.id}:`, error);
          
          await this.pool.query(`
            UPDATE social_scheduled_posts 
            SET status = 'failed', error_message = $1
            WHERE id = $2
          `, [error.message, post.id]);
        }
      }
    } catch (error) {
      console.error('Process scheduled posts error:', error);
    }
  }

  // Get Connected Accounts
  async getConnectedAccounts(userId) {
    try {
      const result = await this.pool.query(`
        SELECT * FROM social_integrations 
        WHERE user_id = $1 AND is_active = true
        ORDER BY created_at DESC
      `, [userId]);

      // Remove sensitive tokens from response
      const accounts = result.rows.map(account => ({
        ...account,
        access_token: account.access_token ? '***masked***' : null,
        refresh_token: account.refresh_token ? '***masked***' : null
      }));

      return accounts;
    } catch (error) {
      console.error('Get connected accounts error:', error);
      throw error;
    }
  }

  // Disconnect Social Account
  async disconnectAccount(userId, integrationId) {
    try {
      await this.pool.query(`
        UPDATE social_integrations 
        SET is_active = false, disconnected_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2
      `, [integrationId, userId]);

      return { success: true };
    } catch (error) {
      console.error('Disconnect account error:', error);
      throw error;
    }
  }

  // Get Social Integration
  async getSocialIntegration(userId, platform) {
    try {
      const result = await this.pool.query(`
        SELECT * FROM social_integrations 
        WHERE user_id = $1 AND platform = $2 AND is_active = true
        ORDER BY created_at DESC
        LIMIT 1
      `, [userId, platform]);

      if (result.rows.length === 0) {
        throw new Error(`${platform} account not connected`);
      }

      // Check if token is expired and refresh if needed
      if (result.rows[0].token_expires_at && result.rows[0].token_expires_at < new Date()) {
        return await this.refreshToken(result.rows[0]);
      }

      return result.rows[0];
    } catch (error) {
      console.error('Get social integration error:', error);
      throw error;
    }
  }

  // Refresh Access Token
  async refreshToken(integration) {
    try {
      if (integration.platform === 'google' && integration.refresh_token) {
        const response = await axios.post('https://oauth2.googleapis.com/token', {
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: integration.refresh_token,
          grant_type: 'refresh_token'
        });

        const { access_token, expires_in } = response.data;
        
        // Update database with new token
        await this.pool.query(`
          UPDATE social_integrations 
          SET access_token = $1, token_expires_at = $2
          WHERE id = $3
        `, [access_token, new Date(Date.now() + expires_in * 1000), integration.id]);

        return {
          ...integration,
          access_token: access_token,
          token_expires_at: new Date(Date.now() + expires_in * 1000)
        };
      }

      // For Facebook, tokens are long-lived for pages
      return integration;
    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }

  // Log Social Post
  async logSocialPost(userId, platform, response, postData) {
    try {
      await this.pool.query(`
        INSERT INTO social_posts 
        (user_id, platform, external_post_id, content, post_data, status, posted_at)
        VALUES ($1, $2, $3, $4, $5, 'published', CURRENT_TIMESTAMP)
      `, [
        userId,
        platform,
        response.id || response.video_id,
        postData.caption || postData.message || postData.title,
        JSON.stringify(postData)
      ]);
    } catch (error) {
      console.error('Social post logging error:', error);
    }
  }

  // Get Social Media Calendar
  async getSocialCalendar(userId, startDate, endDate) {
    try {
      const result = await this.pool.query(`
        SELECT sp.*, si.platform as integration_platform
        FROM social_posts sp
        LEFT JOIN social_integrations si ON sp.user_id = si.user_id AND sp.platform = si.platform
        WHERE sp.user_id = $1 
        AND sp.posted_at BETWEEN $2 AND $3
        UNION ALL
        SELECT ssp.*, si.platform as integration_platform
        FROM social_scheduled_posts ssp
        LEFT JOIN social_integrations si ON ssp.user_id = si.user_id AND ssp.platform = si.platform
        WHERE ssp.user_id = $1 
        AND ssp.scheduled_at BETWEEN $2 AND $3
        ORDER BY COALESCE(sp.posted_at, ssp.scheduled_at) ASC
      `, [userId, startDate, endDate]);

      return result.rows;
    } catch (error) {
      console.error('Social calendar error:', error);
      throw error;
    }
  }

  // Create Social Media Campaign
  async createCampaign(userId, campaignData) {
    try {
      const { name, description, platforms, start_date, end_date, budget, posts } = campaignData;
      
      const result = await this.pool.query(`
        INSERT INTO social_campaigns 
        (user_id, name, description, platforms, start_date, end_date, budget, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', CURRENT_TIMESTAMP)
        RETURNING *
      `, [userId, name, description, JSON.stringify(platforms), start_date, end_date, budget]);

      const campaignId = result.rows[0].id;

      // Add campaign posts
      if (posts && posts.length > 0) {
        for (const post of posts) {
          await this.pool.query(`
            INSERT INTO social_campaign_posts 
            (campaign_id, platform, content, scheduled_at, status, created_at)
            VALUES ($1, $2, $3, $4, 'scheduled', CURRENT_TIMESTAMP)
          `, [campaignId, post.platform, JSON.stringify(post.content), post.scheduled_at]);
        }
      }

      return { ...result.rows[0], posts_added: posts?.length || 0 };
    } catch (error) {
      console.error('Create campaign error:', error);
      throw error;
    }
  }

  // Start Social Media Engine
  startSocialMediaEngine() {
    // Process scheduled posts every 5 minutes
    setInterval(async () => {
      await this.processScheduledPosts();
    }, 5 * 60 * 1000);

    console.log('Social media engine started');
  }

  // Get Cross-Platform Analytics
  async getCrossPlatformAnalytics(userId, dateRange = '30') {
    try {
      const platforms = ['facebook', 'instagram', 'youtube'];
      const analytics = {};

      for (const platform of platforms) {
        try {
          const platformAnalytics = await this.getSocialAnalytics(userId, platform, dateRange);
          analytics[platform] = platformAnalytics;
        } catch (error) {
          console.error(`Error getting ${platform} analytics:`, error);
          analytics[platform] = { error: error.message };
        }
      }

      // Calculate combined metrics
      const combinedMetrics = {
        total_posts: Object.values(analytics).reduce((sum, platform) => {
          return sum + (platform.posts?.length || platform.videos?.length || 0);
        }, 0),
        total_reach: Object.values(analytics).reduce((sum, platform) => {
          return sum + (platform.insights?.[0]?.reach || platform.channel_stats?.[0]?.statistics?.viewCount || 0);
        }, 0),
        total_engagement: Object.values(analytics).reduce((sum, platform) => {
          return sum + (platform.posts?.reduce((postSum, post) => 
            postSum + (post.likes?.summary?.total_count || post.like_count || 0), 0) || 0);
        }, 0)
      };

      return {
        platforms: analytics,
        combined_metrics: combinedMetrics,
        date_range: `${dateRange} days`
      };
    } catch (error) {
      console.error('Cross-platform analytics error:', error);
      throw error;
    }
  }
}

module.exports = SocialMediaService;