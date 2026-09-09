package com.example.user_management.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ratings")
public class Rating {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne
    @JoinColumn(name = "ride_id", nullable = false)
    private Ride ride;

    @ManyToOne
    @JoinColumn(name = "given_by_user_id", nullable = false)
    private User givenBy;

    @ManyToOne
    @JoinColumn(name = "given_to_user_id", nullable = false)
    private User givenTo;

    private Integer stars;

    private String feedback;

    private LocalDateTime createdAt = LocalDateTime.now();


    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public Ride getRide() {
        return ride;
    }

    public void setRide(Ride ride) {
        this.ride = ride;
    }

    public User getGivenBy() {
        return givenBy;
    }

    public void setGivenBy(User givenBy) {
        this.givenBy = givenBy;
    }

    public User getGivenTo() {
        return givenTo;
    }

    public void setGivenTo(User givenTo) {
        this.givenTo = givenTo;
    }

    public Integer getStars() {
        return stars;
    }

    public void setStars(Integer stars) {
        this.stars = stars;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
