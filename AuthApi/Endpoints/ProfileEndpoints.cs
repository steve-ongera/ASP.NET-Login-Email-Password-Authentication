using System.Security.Claims;
using AuthApi.Dtos;
using AuthApi.Models;
using Microsoft.AspNetCore.Identity;

namespace AuthApi.Endpoints;

public static class ProfileEndpoints
{
    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    private const long MaxFileSize = 2 * 1024 * 1024; // 2 MB

    public static void MapProfileEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/profile").RequireAuthorization();

        group.MapGet("/", GetProfile);
        group.MapPut("/", UpdateProfile);
        group.MapPost("/picture", UploadPicture).DisableAntiforgery(); // safe: we use bearer tokens, not cookies
        group.MapDelete("/picture", DeletePicture);
    }

    // GET /api/profile
    private static async Task<IResult> GetProfile(
        ClaimsPrincipal principal, UserManager<AppUser> userManager)
    {
        var user = await userManager.GetUserAsync(principal);
        return user is null ? Results.Unauthorized() : Results.Ok(ToResponse(user));
    }

    // PUT /api/profile
    private static async Task<IResult> UpdateProfile(
        UpdateProfileRequest request, ClaimsPrincipal principal, UserManager<AppUser> userManager)
    {
        var user = await userManager.GetUserAsync(principal);
        if (user is null) return Results.Unauthorized();

        var email = request.Email?.Trim() ?? "";
        if (email == "") return FieldError("Email", "Email is required.");

        // Email change: login uses UserName, so keep UserName and Email in sync
        if (!string.Equals(email, user.Email, StringComparison.OrdinalIgnoreCase))
        {
            if (await userManager.FindByEmailAsync(email) is not null)
                return FieldError("Email", "That email is already in use.");

            var emailResult = await userManager.SetEmailAsync(user, email);
            if (!emailResult.Succeeded) return IdentityErrors(emailResult);

            var userNameResult = await userManager.SetUserNameAsync(user, email);
            if (!userNameResult.Succeeded) return IdentityErrors(userNameResult);
        }

        var phone = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();
        if (phone != user.PhoneNumber)
        {
            var phoneResult = await userManager.SetPhoneNumberAsync(user, phone);
            if (!phoneResult.Succeeded) return IdentityErrors(phoneResult);
        }

        return Results.Ok(ToResponse(user));
    }

    // POST /api/profile/picture  (multipart form field name: "file")
    private static async Task<IResult> UploadPicture(
        IFormFile file, ClaimsPrincipal principal,
        UserManager<AppUser> userManager, IWebHostEnvironment env)
    {
        var user = await userManager.GetUserAsync(principal);
        if (user is null) return Results.Unauthorized();

        if (file is null || file.Length == 0) return FieldError("File", "Please choose an image.");
        if (file.Length > MaxFileSize) return FieldError("File", "Image must be 2 MB or smaller.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(extension))
            return FieldError("File", "Only JPG, PNG or WEBP images are allowed.");

        var folder = Path.Combine(WebRoot(env), "uploads", "profiles");
        Directory.CreateDirectory(folder);

        var fileName = $"{user.Id}_{Guid.NewGuid():N}{extension}";
        await using (var stream = File.Create(Path.Combine(folder, fileName)))
        {
            await file.CopyToAsync(stream);
        }

        DeleteFile(env, user.ProfilePictureUrl); // remove the old picture
        user.ProfilePictureUrl = $"/uploads/profiles/{fileName}";
        await userManager.UpdateAsync(user);

        return Results.Ok(ToResponse(user));
    }

    // DELETE /api/profile/picture
    private static async Task<IResult> DeletePicture(
        ClaimsPrincipal principal, UserManager<AppUser> userManager, IWebHostEnvironment env)
    {
        var user = await userManager.GetUserAsync(principal);
        if (user is null) return Results.Unauthorized();

        DeleteFile(env, user.ProfilePictureUrl);
        user.ProfilePictureUrl = null;
        await userManager.UpdateAsync(user);

        return Results.Ok(ToResponse(user));
    }

    // ---------- helpers ----------

    private static ProfileResponse ToResponse(AppUser user) =>
        new(user.Id, user.Email!, user.PhoneNumber, user.ProfilePictureUrl);

    private static string WebRoot(IWebHostEnvironment env) =>
        env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");

    private static void DeleteFile(IWebHostEnvironment env, string? url)
    {
        if (string.IsNullOrEmpty(url)) return;
        var path = Path.Combine(WebRoot(env), url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        if (File.Exists(path)) File.Delete(path);
    }

    private static IResult FieldError(string field, string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static IResult IdentityErrors(IdentityResult result) =>
        Results.ValidationProblem(result.Errors
            .GroupBy(e => e.Code)
            .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));
}