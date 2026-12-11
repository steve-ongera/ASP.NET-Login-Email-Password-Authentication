using Microsoft.AspNetCore.Identity;

namespace AuthApi.Models;

public class AppUser : IdentityUser
{
    public string? ProfilePictureUrl { get; set; }
}