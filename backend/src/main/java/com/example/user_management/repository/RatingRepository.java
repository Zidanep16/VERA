package com.example.user_management.repository;

import com.example.user_management.entity.Rating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RatingRepository extends JpaRepository<Rating, String> {

    List<Rating> findByRideId(String rideId);

    List<Rating> findByGivenById(String givenById);

    List<Rating> findByGivenToId(String givenToId);
}