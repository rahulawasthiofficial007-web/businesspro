// ERP System & Sales Analytics
// BusinessHub Pro - Complete Enterprise Resource Planning & Business Intelligence

const { Pool } = require('pg');
const cron = require('node-cron');

class ERPService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.initializeReporting();
  }

  // Initialize Reporting System
  initializeReporting() {
    // Create materialized views for performance
    this.createMaterializedViews();
    
    // Start scheduled reporting
    this.startScheduledReporting();
  }

  // Create Materialized Views
  async createMaterializedViews() {
    try {
      // Sales Overview View
      await this.pool.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS mv_sales_overview AS
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          COUNT(*) as total_orders,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as average_order_value,
          COUNT(DISTINCT customer_email) as unique_customers
        FROM orders 
        WHERE status != 'cancelled'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month DESC
      `);

      // Product Performance View
      await this.pool.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS mv_product_performance AS
        SELECT 
          p.id as product_id,
          p.name as product_name,
          p.category,
          COUNT(oi.id) as total_orders,
          SUM(oi.quantity) as total_quantity_sold,
          SUM(oi.total_price) as total_revenue,
          AVG(oi.unit_price) as average_price
        FROM products p
        LEFT JOIN order_items oi ON p.id = oi.product_id
        LEFT JOIN orders o ON oi.order_id = o.id
        WHERE o.status != 'cancelled'
        GROUP BY p.id, p.name, p.category
        ORDER BY total_revenue DESC
      `);

      // Customer Analytics View
      await this.pool.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS mv_customer_analytics AS
        SELECT 
          customer_email,
          COUNT(*) as total_orders,
          SUM(total_amount) as total_spent,
          AVG(total_amount) as average_order_value,
          MIN(created_at) as first_order_date,
          MAX(created_at) as last_order_date,
          CURRENT_DATE - MAX(created_at) as days_since_last_order
        FROM orders 
        WHERE status != 'cancelled'
        GROUP BY customer_email
        ORDER BY total_spent DESC
      `);

      console.log('Materialized views created successfully');
    } catch (error) {
      console.error('Materialized views creation error:', error);
    }
  }

  // Refresh Materialized Views
  async refreshMaterializedViews() {
    try {
      await this.pool.query('REFRESH MATERIALIZED VIEW mv_sales_overview');
      await this.pool.query('REFRESH MATERIALIZED VIEW mv_product_performance');
      await this.pool.query('REFRESH MATERIALIZED VIEW mv_customer_analytics');
      
      console.log('Materialized views refreshed');
    } catch (error) {
      console.error('Materialized views refresh error:', error);
    }
  }

  // Get Sales Dashboard Data
  async getSalesDashboard(userId, dateRange = '30') {
    try {
      const days = parseInt(dateRange);
      
      // Revenue trends
      const revenueTrends = await this.pool.query(`
        SELECT 
          DATE_TRUNC('day', created_at) as date,
          SUM(total_amount) as daily_revenue,
          COUNT(*) as daily_orders,
          COUNT(DISTINCT customer_email) as daily_customers
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled' 
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE_TRUNC('day', created_at)
        ORDER BY date DESC
      `, [userId]);

      // Top products
      const topProducts = await this.pool.query(`
        SELECT 
          p.name,
          p.category,
          SUM(oi.quantity) as total_sold,
          SUM(oi.total_price) as total_revenue
        FROM products p
        JOIN order_items oi ON p.id = oi.product_id
        JOIN orders o ON oi.order_id = o.id
        WHERE o.user_id = $1 AND o.status != 'cancelled'
        AND o.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY p.id, p.name, p.category
        ORDER BY total_revenue DESC
        LIMIT 10
      `, [userId]);

      // Customer segments
      const customerSegments = await this.pool.query(`
        SELECT 
          CASE 
            WHEN total_orders >= 10 THEN 'VIP'
            WHEN total_orders >= 5 THEN 'Loyal'
            WHEN total_orders >= 2 THEN 'Regular'
            ELSE 'New'
          END as segment,
          COUNT(*) as customer_count,
          SUM(total_spent) as segment_revenue,
          AVG(total_spent) as avg_customer_value
        FROM (
          SELECT 
            customer_email,
            COUNT(*) as total_orders,
            SUM(total_amount) as total_spent
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          GROUP BY customer_email
        ) customer_data
        GROUP BY 
          CASE 
            WHEN total_orders >= 10 THEN 'VIP'
            WHEN total_orders >= 5 THEN 'Loyal'
            WHEN total_orders >= 2 THEN 'Regular'
            ELSE 'New'
          END
        ORDER BY segment_revenue DESC
      `, [userId]);

      // Conversion funnel
      const conversionFunnel = await this.pool.query(`
        SELECT 
          'Visitors' as stage,
          COUNT(DISTINCT session_id) as count
        FROM analytics_events 
        WHERE user_id = $1 AND event_type = 'page_view'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        
        UNION ALL
        
        SELECT 
          'Product Views' as stage,
          COUNT(DISTINCT ae.session_id) as count
        FROM analytics_events ae
        WHERE ae.user_id = $1 AND ae.event_type = 'product_view'
        AND ae.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        
        UNION ALL
        
        SELECT 
          'Add to Cart' as stage,
          COUNT(DISTINCT ae.session_id) as count
        FROM analytics_events ae
        WHERE ae.user_id = $1 AND ae.event_type = 'add_to_cart'
        AND ae.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        
        UNION ALL
        
        SELECT 
          'Checkout Started' as stage,
          COUNT(DISTINCT ae.session_id) as count
        FROM analytics_events ae
        WHERE ae.user_id = $1 AND ae.event_type = 'checkout_started'
        AND ae.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        
        UNION ALL
        
        SELECT 
          'Orders Completed' as stage,
          COUNT(*) as count
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
      `, [userId]);

      return {
        revenue_trends: revenueTrends.rows,
        top_products: topProducts.rows,
        customer_segments: customerSegments.rows,
        conversion_funnel: conversionFunnel.rows
      };
    } catch (error) {
      console.error('Sales dashboard error:', error);
      throw error;
    }
  }

  // Get Financial Reports
  async getFinancialReports(userId, period = 'monthly', year = null) {
    try {
      const currentYear = year || new Date().getFullYear();
      
      // Revenue by period
      let revenueQuery;
      if (period === 'monthly') {
        revenueQuery = `
          SELECT 
            DATE_TRUNC('month', created_at) as period,
            SUM(total_amount) as revenue,
            COUNT(*) as order_count,
            AVG(total_amount) as avg_order_value
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          AND EXTRACT(YEAR FROM created_at) = $2
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY period DESC
        `;
      } else if (period === 'quarterly') {
        revenueQuery = `
          SELECT 
            DATE_TRUNC('quarter', created_at) as period,
            SUM(total_amount) as revenue,
            COUNT(*) as order_count,
            AVG(total_amount) as avg_order_value
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          AND EXTRACT(YEAR FROM created_at) = $2
          GROUP BY DATE_TRUNC('quarter', created_at)
          ORDER BY period DESC
        `;
      } else {
        revenueQuery = `
          SELECT 
            DATE_TRUNC('year', created_at) as period,
            SUM(total_amount) as revenue,
            COUNT(*) as order_count,
            AVG(total_amount) as avg_order_value
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          GROUP BY DATE_TRUNC('year', created_at)
          ORDER BY period DESC
        `;
      }

      const revenueData = await this.pool.query(revenueQuery, [userId, currentYear]);

      // Profit analysis (simplified)
      const profitAnalysis = await this.pool.query(`
        SELECT 
          DATE_TRUNC('${period}', o.created_at) as period,
          SUM(o.total_amount) as revenue,
          SUM(o.total_amount * 0.7) as cost_of_goods, -- Assuming 70% COGS
          SUM(o.total_amount * 0.3) as gross_profit,
          (SUM(o.total_amount * 0.3) / NULLIF(SUM(o.total_amount), 0)) * 100 as profit_margin
        FROM orders o
        WHERE o.user_id = $1 AND o.status != 'cancelled'
        AND EXTRACT(YEAR FROM o.created_at) = $2
        GROUP BY DATE_TRUNC('${period}', o.created_at)
        ORDER BY period DESC
      `, [userId, currentYear]);

      // Payment method breakdown
      const paymentMethods = await this.pool.query(`
        SELECT 
          payment_method,
          COUNT(*) as order_count,
          SUM(total_amount) as revenue,
          (COUNT(*) * 100.0 / (SELECT COUNT(*) FROM orders WHERE user_id = $1 AND status != 'cancelled')) as percentage
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND EXTRACT(YEAR FROM created_at) = $2
        GROUP BY payment_method
        ORDER BY revenue DESC
      `, [userId, currentYear]);

      return {
        revenue_data: revenueData.rows,
        profit_analysis: profitAnalysis.rows,
        payment_methods: paymentMethods.rows
      };
    } catch (error) {
      console.error('Financial reports error:', error);
      throw error;
    }
  }

  // Get Inventory Reports
  async getInventoryReports(userId) {
    try {
      // Stock levels
      const stockLevels = await this.pool.query(`
        SELECT 
          id,
          name,
          category,
          inventory_quantity,
          track_inventory,
          CASE 
            WHEN NOT track_inventory THEN 'Not Tracked'
            WHEN inventory_quantity = 0 THEN 'Out of Stock'
            WHEN inventory_quantity <= 10 THEN 'Low Stock'
            ELSE 'In Stock'
          END as stock_status,
          (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id) as total_orders
        FROM products p
        WHERE p.user_id = $1
        ORDER BY 
          CASE 
            WHEN inventory_quantity = 0 AND track_inventory THEN 1
            WHEN inventory_quantity <= 10 AND track_inventory THEN 2
            ELSE 3
          END,
          total_orders DESC
      `, [userId]);

      // Low stock alerts
      const lowStock = await this.pool.query(`
        SELECT 
          name,
          inventory_quantity,
          (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id AND oi.created_at >= CURRENT_DATE - INTERVAL '30 days') as recent_orders
        FROM products p
        WHERE p.user_id = $1 
        AND p.track_inventory = true 
        AND p.inventory_quantity <= 10
        ORDER BY inventory_quantity ASC
      `, [userId]);

      // Top selling products
      const topSelling = await this.pool.query(`
        SELECT 
          p.name,
          p.category,
          p.inventory_quantity,
          SUM(oi.quantity) as total_sold,
          SUM(oi.total_price) as total_revenue
        FROM products p
        JOIN order_items oi ON p.id = oi.product_id
        JOIN orders o ON oi.order_id = o.id
        WHERE p.user_id = $1 AND o.status != 'cancelled'
        AND o.created_at >= CURRENT_DATE - INTERVAL '90 days'
        GROUP BY p.id, p.name, p.category, p.inventory_quantity
        ORDER BY total_sold DESC
        LIMIT 20
      `, [userId]);

      return {
        stock_levels: stockLevels.rows,
        low_stock_alerts: lowStock.rows,
        top_selling: topSelling.rows
      };
    } catch (error) {
      console.error('Inventory reports error:', error);
      throw error;
    }
  }

  // Get Customer Analytics
  async getCustomerAnalytics(userId, dateRange = '90') {
    try {
      const days = parseInt(dateRange);
      
      // Customer lifetime value
      const clvData = await this.pool.query(`
        SELECT 
          customer_email,
          COUNT(*) as total_orders,
          SUM(total_amount) as total_spent,
          AVG(total_amount) as avg_order_value,
          MIN(created_at) as first_order,
          MAX(created_at) as last_order,
          CURRENT_DATE - MAX(created_at) as days_since_last_order,
          (MAX(created_at) - MIN(created_at)) as customer_lifetime_days
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY customer_email
        ORDER BY total_spent DESC
      `, [userId]);

      // Repeat purchase rate
      const repeatRate = await this.pool.query(`
        SELECT 
          COUNT(DISTINCT customer_email) as total_customers,
          COUNT(DISTINCT CASE WHEN order_count > 1 THEN customer_email END) as repeat_customers,
          (COUNT(DISTINCT CASE WHEN order_count > 1 THEN customer_email END) * 100.0 / COUNT(DISTINCT customer_email)) as repeat_rate
        FROM (
          SELECT customer_email, COUNT(*) as order_count
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
          GROUP BY customer_email
        ) customer_orders
      `, [userId]);

      // Customer acquisition cost (simplified)
      const cacData = await this.pool.query(`
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          COUNT(DISTINCT customer_email) as new_customers,
          1000 as marketing_spend, -- Placeholder
          (1000.0 / COUNT(DISTINCT customer_email)) as cac
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month DESC
      `, [userId]);

      // Churn analysis
      const churnData = await this.pool.query(`
        SELECT 
          COUNT(DISTINCT customer_email) as total_customers,
          COUNT(DISTINCT CASE WHEN days_since_last_order > 90 THEN customer_email END) as churned_customers,
          (COUNT(DISTINCT CASE WHEN days_since_last_order > 90 THEN customer_email END) * 100.0 / COUNT(DISTINCT customer_email)) as churn_rate
        FROM (
          SELECT 
            customer_email,
            CURRENT_DATE - MAX(created_at) as days_since_last_order
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
          GROUP BY customer_email
        ) customer_activity
      `, [userId]);

      return {
        clv_data: clvData.rows,
        repeat_rate: repeatRate.rows[0],
        cac_data: cacData.rows,
        churn_data: churnData.rows[0]
      };
    } catch (error) {
      console.error('Customer analytics error:', error);
      throw error;
    }
  }

  // Get Marketing Analytics
  async getMarketingAnalytics(userId, dateRange = '30') {
    try {
      const days = parseInt(dateRange);
      
      // Campaign performance
      const campaignPerformance = await this.pool.query(`
        SELECT 
          ec.name,
          ec.status,
          ec.total_recipients,
          ec.sent_count,
          ec.opened_count,
          ec.clicked_count,
          (ec.opened_count * 100.0 / NULLIF(ec.sent_count, 0)) as open_rate,
          (ec.clicked_count * 100.0 / NULLIF(ec.opened_count, 0)) as click_rate,
          ec.created_at
        FROM email_campaigns ec
        WHERE ec.user_id = $1 
        AND ec.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        ORDER BY ec.created_at DESC
      `, [userId]);

      // Website traffic sources
      const trafficSources = await this.pool.query(`
        SELECT 
          CASE 
            WHEN referrer LIKE '%google%' THEN 'Google'
            WHEN referrer LIKE '%facebook%' THEN 'Facebook'
            WHEN referrer LIKE '%instagram%' THEN 'Instagram'
            WHEN referrer LIKE '%twitter%' THEN 'Twitter'
            WHEN referrer LIKE '%linkedin%' THEN 'LinkedIn'
            WHEN referrer IS NULL OR referrer = '' THEN 'Direct'
            ELSE 'Other'
          END as source,
          COUNT(DISTINCT session_id) as sessions,
          COUNT(*) as page_views
        FROM analytics_events 
        WHERE user_id = $1 AND event_type = 'page_view'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY 
          CASE 
            WHEN referrer LIKE '%google%' THEN 'Google'
            WHEN referrer LIKE '%facebook%' THEN 'Facebook'
            WHEN referrer LIKE '%instagram%' THEN 'Instagram'
            WHEN referrer LIKE '%twitter%' THEN 'Twitter'
            WHEN referrer LIKE '%linkedin%' THEN 'LinkedIn'
            WHEN referrer IS NULL OR referrer = '' THEN 'Direct'
            ELSE 'Other'
          END
        ORDER BY sessions DESC
      `, [userId]);

      // Conversion by source
      const conversionBySource = await this.pool.query(`
        SELECT 
          CASE 
            WHEN ae.referrer LIKE '%google%' THEN 'Google'
            WHEN ae.referrer LIKE '%facebook%' THEN 'Facebook'
            WHEN ae.referrer LIKE '%instagram%' THEN 'Instagram'
            WHEN ae.referrer LIKE '%twitter%' THEN 'Twitter'
            WHEN ae.referrer LIKE '%linkedin%' THEN 'LinkedIn'
            WHEN ae.referrer IS NULL OR ae.referrer = '' THEN 'Direct'
            ELSE 'Other'
          END as source,
          COUNT(DISTINCT ae.session_id) as sessions,
          COUNT(DISTINCT o.customer_email) as conversions,
          (COUNT(DISTINCT o.customer_email) * 100.0 / NULLIF(COUNT(DISTINCT ae.session_id), 0)) as conversion_rate
        FROM analytics_events ae
        LEFT JOIN orders o ON ae.session_id = o.session_id AND o.status != 'cancelled'
        WHERE ae.user_id = $1 AND ae.event_type = 'page_view'
        AND ae.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY 
          CASE 
            WHEN ae.referrer LIKE '%google%' THEN 'Google'
            WHEN ae.referrer LIKE '%facebook%' THEN 'Facebook'
            WHEN ae.referrer LIKE '%instagram%' THEN 'Instagram'
            WHEN ae.referrer LIKE '%twitter%' THEN 'Twitter'
            WHEN ae.referrer LIKE '%linkedin%' THEN 'LinkedIn'
            WHEN ae.referrer IS NULL OR ae.referrer = '' THEN 'Direct'
            ELSE 'Other'
          END
        ORDER BY conversions DESC
      `, [userId]);

      return {
        campaign_performance: campaignPerformance.rows,
        traffic_sources: trafficSources.rows,
        conversion_by_source: conversionBySource.rows
      };
    } catch (error) {
      console.error('Marketing analytics error:', error);
      throw error;
    }
  }

  // Generate Business Report
  async generateBusinessReport(userId, reportType = 'comprehensive', dateRange = '30') {
    try {
      const report = {
        generated_at: new Date().toISOString(),
        report_type: reportType,
        date_range: `${dateRange} days`,
        user_id: userId
      };

      // Executive Summary
      report.executive_summary = await this.getExecutiveSummary(userId, dateRange);

      // Sales Performance
      report.sales_performance = await this.getSalesPerformance(userId, dateRange);

      // Financial Overview
      report.financial_overview = await this.getFinancialOverview(userId, dateRange);

      // Customer Insights
      report.customer_insights = await this.getCustomerInsights(userId, dateRange);

      // Marketing Effectiveness
      report.marketing_effectiveness = await this.getMarketingEffectiveness(userId, dateRange);

      // Operational Metrics
      report.operational_metrics = await this.getOperationalMetrics(userId, dateRange);

      // Recommendations
      report.recommendations = await this.generateRecommendations(report);

      return report;
    } catch (error) {
      console.error('Business report generation error:', error);
      throw error;
    }
  }

  // Get Executive Summary
  async getExecutiveSummary(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const summary = await this.pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as total_orders,
          (SELECT SUM(total_amount) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as total_revenue,
          (SELECT AVG(total_amount) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as avg_order_value,
          (SELECT COUNT(DISTINCT customer_email) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as unique_customers,
          (SELECT COUNT(*) FROM crm_contacts WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as new_leads,
          (SELECT COUNT(*) FROM websites WHERE user_id = $1 AND status = 'published') as active_websites
      `, [userId]);

      return summary.rows[0];
    } catch (error) {
      console.error('Executive summary error:', error);
      throw error;
    }
  }

  // Get Sales Performance
  async getSalesPerformance(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const performance = await this.pool.query(`
        SELECT 
          DATE_TRUNC('day', created_at) as date,
          COUNT(*) as orders,
          SUM(total_amount) as revenue,
          AVG(total_amount) as avg_order_value
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE_TRUNC('day', created_at)
        ORDER BY date DESC
      `, [userId]);

      return performance.rows;
    } catch (error) {
      console.error('Sales performance error:', error);
      throw error;
    }
  }

  // Get Financial Overview
  async getFinancialOverview(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const overview = await this.pool.query(`
        SELECT 
          SUM(total_amount) as revenue,
          SUM(total_amount * 0.7) as costs,
          SUM(total_amount * 0.3) as profit,
          (SUM(total_amount * 0.3) / NULLIF(SUM(total_amount), 0)) * 100 as profit_margin
        FROM orders 
        WHERE user_id = $1 AND status != 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
      `, [userId]);

      return overview.rows[0];
    } catch (error) {
      console.error('Financial overview error:', error);
      throw error;
    }
  }

  // Get Customer Insights
  async getCustomerInsights(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const insights = await this.pool.query(`
        SELECT 
          COUNT(DISTINCT customer_email) as total_customers,
          COUNT(DISTINCT CASE WHEN order_count > 1 THEN customer_email END) as repeat_customers,
          AVG(total_spent) as avg_customer_value,
          AVG(order_count) as avg_orders_per_customer
        FROM (
          SELECT 
            customer_email,
            COUNT(*) as order_count,
            SUM(total_amount) as total_spent
          FROM orders 
          WHERE user_id = $1 AND status != 'cancelled'
          AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
          GROUP BY customer_email
        ) customer_data
      `, [userId]);

      return insights.rows[0];
    } catch (error) {
      console.error('Customer insights error:', error);
      throw error;
    }
  }

  // Get Marketing Effectiveness
  async getMarketingEffectiveness(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const effectiveness = await this.pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM email_campaigns WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as campaigns_sent,
          (SELECT SUM(opened_count) FROM email_campaigns WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as total_opens,
          (SELECT SUM(clicked_count) FROM email_campaigns WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as total_clicks,
          (SELECT COUNT(DISTINCT session_id) FROM analytics_events WHERE user_id = $1 AND event_type = 'page_view' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as website_visitors
      `, [userId]);

      return effectiveness.rows[0];
    } catch (error) {
      console.error('Marketing effectiveness error:', error);
      throw error;
    }
  }

  // Get Operational Metrics
  async getOperationalMetrics(userId, dateRange) {
    try {
      const days = parseInt(dateRange);
      
      const metrics = await this.pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM websites WHERE user_id = $1 AND status = 'published') as active_websites,
          (SELECT COUNT(*) FROM crm_contacts WHERE user_id = $1 AND status = 'new' AND created_at >= CURRENT_DATE - INTERVAL '${days} days') as new_leads,
          (SELECT COUNT(*) FROM lms_courses WHERE user_id = $1 AND is_published = true) as active_courses,
          (SELECT COUNT(*) FROM products WHERE user_id = $1 AND track_inventory = true AND inventory_quantity <= 10) as low_stock_items
      `, [userId]);

      return metrics.rows[0];
    } catch (error) {
      console.error('Operational metrics error:', error);
      throw error;
    }
  }

  // Generate Recommendations
  async generateRecommendations(report) {
    const recommendations = [];

    // Sales recommendations
    if (report.sales_performance && report.sales_performance.length > 0) {
      const avgRevenue = report.sales_performance.reduce((sum, day) => sum + parseFloat(day.revenue || 0), 0) / report.sales_performance.length;
      
      if (avgRevenue < 1000) {
        recommendations.push({
          category: 'Sales',
          priority: 'High',
          title: 'Increase Average Order Value',
          description: 'Your average daily revenue is below $1000. Consider upselling strategies or bundle offers.'
        });
      }
    }

    // Customer recommendations
    if (report.customer_insights) {
      const repeatRate = (report.customer_insights.repeat_customers / report.customer_insights.total_customers) * 100;
      
      if (repeatRate < 30) {
        recommendations.push({
          category: 'Customer',
          priority: 'Medium',
          title: 'Improve Customer Retention',
          description: `Your repeat customer rate is ${repeatRate.toFixed(1)}%. Implement loyalty programs or email campaigns.`
        });
      }
    }

    // Marketing recommendations
    if (report.marketing_effectiveness) {
      if (report.marketing_effectiveness.campaigns_sent === 0) {
        recommendations.push({
          category: 'Marketing',
          priority: 'High',
          title: 'Start Email Marketing',
          description: 'You haven\'t sent any email campaigns. Start with a welcome series for new contacts.'
        });
      }
    }

    return recommendations;
  }

  // Start Scheduled Reporting
  startScheduledReporting() {
    // Refresh materialized views daily
    cron.schedule('0 2 * * *', async () => {
      await this.refreshMaterializedViews();
    });

    // Generate daily reports
    cron.schedule('0 8 * * *', async () => {
      await this.generateDailyReports();
    });

    // Generate weekly reports
    cron.schedule('0 9 * * 1', async () => {
      await this.generateWeeklyReports();
    });

    // Generate monthly reports
    cron.schedule('0 10 1 * *', async () => {
      await this.generateMonthlyReports();
    });

    console.log('ERP scheduled reporting started');
  }

  // Generate Daily Reports
  async generateDailyReports() {
    try {
      // Get all active users
      const users = await this.pool.query(`
        SELECT id FROM users WHERE status = 'active'
      `);

      for (const user of users.rows) {
        const report = await this.generateBusinessReport(user.id, 'daily', '1');
        
        // Store report or send notification
        console.log(`Daily report generated for user ${user.id}`);
      }
    } catch (error) {
      console.error('Daily reports generation error:', error);
    }
  }

  // Generate Weekly Reports
  async generateWeeklyReports() {
    try {
      const users = await this.pool.query(`
        SELECT id FROM users WHERE status = 'active'
      `);

      for (const user of users.rows) {
        const report = await this.generateBusinessReport(user.id, 'weekly', '7');
        
        console.log(`Weekly report generated for user ${user.id}`);
      }
    } catch (error) {
      console.error('Weekly reports generation error:', error);
    }
  }

  // Generate Monthly Reports
  async generateMonthlyReports() {
    try {
      const users = await this.pool.query(`
        SELECT id FROM users WHERE status = 'active'
      `);

      for (const user of users.rows) {
        const report = await this.generateBusinessReport(user.id, 'monthly', '30');
        
        console.log(`Monthly report generated for user ${user.id}`);
      }
    } catch (error) {
      console.error('Monthly reports generation error:', error);
    }
  }

  // Get KPI Dashboard
  async getKPIDashboard(userId) {
    try {
      const kpis = await this.pool.query(`
        SELECT 
          -- Revenue KPIs
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '30 days') as monthly_revenue,
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '7 days') as weekly_revenue,
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE) as total_revenue,
          
          -- Order KPIs
          (SELECT COUNT(*) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '30 days') as monthly_orders,
          (SELECT COUNT(*) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '7 days') as weekly_orders,
          (SELECT COUNT(*) FROM orders WHERE user_id = $1 AND status != 'cancelled') as total_orders,
          
          -- Customer KPIs
          (SELECT COUNT(DISTINCT customer_email) FROM orders WHERE user_id = $1 AND status != 'cancelled' AND created_at >= CURRENT_DATE - INTERVAL '30 days') as monthly_customers,
          (SELECT COUNT(DISTINCT customer_email) FROM orders WHERE user_id = $1 AND status != 'cancelled') as total_customers,
          
          -- Website KPIs
          (SELECT COUNT(*) FROM websites WHERE user_id = $1 AND status = 'published') as active_websites,
          (SELECT COUNT(*) FROM crm_contacts WHERE user_id = $1) as total_leads,
          
          -- Course KPIs
          (SELECT COUNT(*) FROM lms_courses WHERE user_id = $1 AND is_published = true) as active_courses,
          (SELECT COUNT(*) FROM lms_enrollments WHERE course_id IN (SELECT id FROM lms_courses WHERE user_id = $1)) as total_enrollments
      `, [userId]);

      return kpis.rows[0];
    } catch (error) {
      console.error('KPI dashboard error:', error);
      throw error;
    }
  }
}

module.exports = ERPService;