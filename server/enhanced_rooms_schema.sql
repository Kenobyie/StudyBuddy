-- Enhanced schema for Study Rooms functionality
-- This adds tables to support the current room features while keeping your original schema intact

USE studybuddy;

-- Add missing columns to existing study_rooms table
ALTER TABLE study_rooms 
ADD COLUMN topic VARCHAR(255) DEFAULT 'General',
ADD COLUMN max_members INT DEFAULT 10,
ADD COLUMN host_id INT,
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD CONSTRAINT fk_study_rooms_host FOREIGN KEY (host_id) REFERENCES user(user_id) ON DELETE CASCADE;

-- Create room_members table to track who's in each room
CREATE TABLE IF NOT EXISTS room_members (
  room_id INT,
  user_id INT,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (room_id, user_id),
  CONSTRAINT fk_room_members_room FOREIGN KEY (room_id) REFERENCES study_rooms(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_room_members_user FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Create room_messages table for chat messages
CREATE TABLE IF NOT EXISTS room_messages (
  message_id VARCHAR(36) PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  user_name VARCHAR(190) NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_room_messages_room FOREIGN KEY (room_id) REFERENCES study_rooms(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_room_messages_user FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Create indexes for better performance
CREATE INDEX idx_room_messages_room_time ON room_messages(room_id, created_at);
CREATE INDEX idx_room_members_user ON room_members(user_id);