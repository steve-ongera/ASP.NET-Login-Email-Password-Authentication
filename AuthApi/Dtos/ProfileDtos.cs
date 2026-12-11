namespace AuthApi.Dtos;

public record ProfileResponse(
    string Id,
    string Email,
    string? PhoneNumber,
    string? ProfilePictureUrl);

public record UpdateProfileRequest(
    string Email,
    string? PhoneNumber);