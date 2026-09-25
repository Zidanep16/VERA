package com.example.user_management.dto;

public class RatingRequest {

    private String rideId;
    private String givenById;
    private String givenToId;
    private Integer stars;
    private String feedback;

    public RatingRequest() {
    }

    public String getRideId() {
        return rideId;
    }

    public void setRideId(String rideId) {
        this.rideId = rideId;
    }

    public String getGivenById() {
        return givenById;
    }

    public void setGivenById(String givenById) {
        this.givenById = givenById;
    }

    public String getGivenToId() {
        return givenToId;
    }

    public void setGivenToId(String givenToId) {
        this.givenToId = givenToId;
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
}