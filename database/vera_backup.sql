-- ############################################################################
-- WARNING: this is the FULL schema for a NEW, EMPTY database named `vera`.
-- It starts every table with DROP TABLE IF EXISTS, so importing it into a
-- database that already contains your data WILL ERASE that data.
-- Existing database? Do NOT import this file - use the migration_*.sql scripts
-- instead (see database/README.md).
-- ############################################################################
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: vera_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `drivers`
--

DROP TABLE IF EXISTS `drivers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `drivers` (
  `id` varchar(255) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `current_latitude` double DEFAULT NULL,
  `current_longitude` double DEFAULT NULL,
  `id_document_url` varchar(255) DEFAULT NULL,
  `is_approved` bit(1) NOT NULL,
  `last_location_update` datetime(6) DEFAULT NULL,
  `license_document_url` varchar(255) DEFAULT NULL,
  `license_number` varchar(255) DEFAULT NULL,
  `profile_picture_url` varchar(255) DEFAULT NULL,
  `rating` double DEFAULT NULL,
  `registration_number` varchar(255) DEFAULT NULL,
  `status` enum('OFFLINE','ONLINE','ON_TRIP') DEFAULT NULL,
  `total_trips` int DEFAULT NULL,
  `vehicle_color` varchar(255) DEFAULT NULL,
  `vehicle_make` varchar(255) DEFAULT NULL,
  `vehicle_model` varchar(255) DEFAULT NULL,
  `vehicle_year` varchar(255) DEFAULT NULL,
  `user_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKojm6yjeacqc5cthc73k5twsnj` (`user_id`),
  UNIQUE KEY `UKcr60ij36fuvtcb87298g6rct6` (`license_number`),
  UNIQUE KEY `UK5ulupuamtll14tpcw3s6a0fdi` (`registration_number`),
  CONSTRAINT `FKfscpnjt46gco44xh86l99rxh7` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `drivers`
--

LOCK TABLES `drivers` WRITE;
/*!40000 ALTER TABLE `drivers` DISABLE KEYS */;
/*!40000 ALTER TABLE `drivers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `earnings`
--

DROP TABLE IF EXISTS `earnings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `earnings` (
  `id` varchar(255) NOT NULL,
  `amount` double DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `driver_id` varchar(255) NOT NULL,
  `ride_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK72nngd8i5vtfqrttbc4hyymhf` (`ride_id`),
  KEY `FKliyg65ctli2gl0wgbi04leb91` (`driver_id`),
  CONSTRAINT `FK1k62mf9nbmlrm7bfcf3yow6vi` FOREIGN KEY (`ride_id`) REFERENCES `rides` (`id`),
  CONSTRAINT `FKliyg65ctli2gl0wgbi04leb91` FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `earnings`
--

LOCK TABLES `earnings` WRITE;
/*!40000 ALTER TABLE `earnings` DISABLE KEYS */;
/*!40000 ALTER TABLE `earnings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` varchar(255) NOT NULL,
  `amount` double DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `payment_method` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `passenger_id` varchar(255) NOT NULL,
  `ride_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKs5ytjrssqp5aruxam4y399qi0` (`ride_id`),
  KEY `FKtay1w2tywv684xsbknwjysh4c` (`passenger_id`),
  CONSTRAINT `FKs06nwvvpunmsictub5nh1rnkg` FOREIGN KEY (`ride_id`) REFERENCES `rides` (`id`),
  CONSTRAINT `FKtay1w2tywv684xsbknwjysh4c` FOREIGN KEY (`passenger_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ratings`
--

DROP TABLE IF EXISTS `ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ratings` (
  `id` varchar(255) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `feedback` varchar(255) DEFAULT NULL,
  `stars` int DEFAULT NULL,
  `given_by_user_id` varchar(255) NOT NULL,
  `given_to_user_id` varchar(255) NOT NULL,
  `ride_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKfmepgkrdn4xbosktvc2u9wbs4` (`given_by_user_id`),
  KEY `FKq2iml3qyr97fuj1olejbb9sgg` (`given_to_user_id`),
  KEY `FKpn9mvopg00wpfi5xti2wf3p1s` (`ride_id`),
  CONSTRAINT `FKfmepgkrdn4xbosktvc2u9wbs4` FOREIGN KEY (`given_by_user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKpn9mvopg00wpfi5xti2wf3p1s` FOREIGN KEY (`ride_id`) REFERENCES `rides` (`id`),
  CONSTRAINT `FKq2iml3qyr97fuj1olejbb9sgg` FOREIGN KEY (`given_to_user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ratings`
--

LOCK TABLES `ratings` WRITE;
/*!40000 ALTER TABLE `ratings` DISABLE KEYS */;
/*!40000 ALTER TABLE `ratings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rides`
--

DROP TABLE IF EXISTS `rides`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rides` (
  `id` varchar(255) NOT NULL,
  `accepted_at` datetime(6) DEFAULT NULL,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `distance_km` double DEFAULT NULL,
  `dropoff_address` varchar(255) DEFAULT NULL,
  `dropoff_latitude` double DEFAULT NULL,
  `dropoff_longitude` double DEFAULT NULL,
  `duration_minutes` double DEFAULT NULL,
  `estimated_price` double DEFAULT NULL,
  `final_price` double DEFAULT NULL,
  `pickup_address` varchar(255) DEFAULT NULL,
  `pickup_latitude` double DEFAULT NULL,
  `pickup_longitude` double DEFAULT NULL,
  `ride_type` enum('NOW','SCHEDULED') DEFAULT NULL,
  `scheduled_time` datetime(6) DEFAULT NULL,
  `share_trip_token` varchar(255) DEFAULT NULL,
  `started_at` datetime(6) DEFAULT NULL,
  `status` enum('ACCEPTED','CANCELLED','COMPLETED','DRIVER_ARRIVING','IN_PROGRESS','PENDING') DEFAULT NULL,
  `driver_id` varchar(255) DEFAULT NULL,
  `passenger_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK6dc5yfraik8td3vwcqgf02s3o` (`driver_id`),
  KEY `FKlrksix48xchjwkm5i17jwqo29` (`passenger_id`),
  CONSTRAINT `FK6dc5yfraik8td3vwcqgf02s3o` FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`),
  CONSTRAINT `FKlrksix48xchjwkm5i17jwqo29` FOREIGN KEY (`passenger_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rides`
--

LOCK TABLES `rides` WRITE;
/*!40000 ALTER TABLE `rides` DISABLE KEYS */;
/*!40000 ALTER TABLE `rides` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sos_alerts`
--

DROP TABLE IF EXISTS `sos_alerts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sos_alerts` (
  `id` varchar(255) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `latitude` double DEFAULT NULL,
  `longitude` double DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `resolved` bit(1) NOT NULL,
  `ride_id` varchar(255) DEFAULT NULL,
  `user_id` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_sos_alerts_user` (`user_id`),
  KEY `fk_sos_alerts_ride` (`ride_id`),
  CONSTRAINT `fk_sos_alerts_ride` FOREIGN KEY (`ride_id`) REFERENCES `rides` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_sos_alerts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sos_alerts`
--

LOCK TABLES `sos_alerts` WRITE;
/*!40000 ALTER TABLE `sos_alerts` DISABLE KEYS */;
/*!40000 ALTER TABLE `sos_alerts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(255) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `hashed_password` varchar(255) DEFAULT NULL,
  `is_active` bit(1) NOT NULL,
  `is_female_verified` bit(1) NOT NULL,
  `is_verified` bit(1) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `role` enum('ADMIN','DRIVER','PASSENGER') DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `id_document_url` varchar(255) DEFAULT NULL,
  `selfie_url` varchar(255) DEFAULT NULL,
  `verification_status` enum('NOT_SUBMITTED','PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'NOT_SUBMITTED',
  `verification_submitted_at` datetime(6) DEFAULT NULL,
  `verification_reviewed_at` datetime(6) DEFAULT NULL,
  `verification_reviewed_by` varchar(255) DEFAULT NULL,
  `verification_rejection_reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`),
  UNIQUE KEY `UKdu5v5sr43g5bfnji4vb8hg5s3` (`phone`),
  KEY `fk_users_verification_reviewed_by` (`verification_reviewed_by`),
  CONSTRAINT `fk_users_verification_reviewed_by` FOREIGN KEY (`verification_reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-08-06 13:20:15
