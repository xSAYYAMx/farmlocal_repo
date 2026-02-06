-- Create database if not exists
CREATE DATABASE IF NOT EXISTS farmlokal;
USE farmlokal;

-- Products table with optimized indexes for large datasets
CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    farmer_id BIGINT UNSIGNED NOT NULL,
    farmer_name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    image_url VARCHAR(500),
    is_organic BOOLEAN DEFAULT FALSE,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes for performance
    INDEX idx_category (category),
    INDEX idx_farmer_id (farmer_id),
    INDEX idx_price (price),
    INDEX idx_is_available (is_available),
    INDEX idx_created_at (created_at),
    INDEX idx_location (location),
    
    -- Composite indexes for common queries
    INDEX idx_category_price (category, price),
    INDEX idx_category_available (category, is_available),
    INDEX idx_available_created (is_available, created_at),
    
    -- Full-text search index
    FULLTEXT INDEX idx_fulltext_search (name, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Farmers table
CREATE TABLE IF NOT EXISTS farmers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    location VARCHAR(255),
    rating DECIMAL(3, 2) DEFAULT 0.00,
    total_products INT UNSIGNED DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_location (location),
    INDEX idx_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Webhook events table for idempotency
CREATE TABLE IF NOT EXISTS webhook_events (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    event_id VARCHAR(255) UNIQUE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSON,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    retry_count INT UNSIGNED DEFAULT 0,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_event_id (event_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- API request logs for monitoring
CREATE TABLE IF NOT EXISTS api_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INT,
    response_time_ms INT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_endpoint (endpoint),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample farmers
INSERT INTO farmers (name, email, phone, location, rating) VALUES
('Ramesh Kumar', 'ramesh@farmlokal.com', '+91-9876543210', 'Bangalore', 4.5),
('Sunita Devi', 'sunita@farmlokal.com', '+91-9876543211', 'Pune', 4.8),
('Vijay Singh', 'vijay@farmlokal.com', '+91-9876543212', 'Delhi', 4.2),
('Lakshmi Reddy', 'lakshmi@farmlokal.com', '+91-9876543213', 'Hyderabad', 4.7),
('Anil Patel', 'anil@farmlokal.com', '+91-9876543214', 'Mumbai', 4.6);
