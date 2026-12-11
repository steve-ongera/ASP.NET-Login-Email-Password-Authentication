using System.Security.Claims;
using AuthApi.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Database (PostgreSQL)
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// 2. Identity: email + password users, token login
builder.Services.AddAuthorization();
builder.Services.AddIdentityApiEndpoints<IdentityUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Password.RequireNonAlphanumeric = false; // no symbol needed
        options.Password.RequireUppercase = false;  
    })
    .AddEntityFrameworkStores<AppDbContext>();

// 3. CORS so the React app (Vite on port 5173) can call the API
builder.Services.AddCors(options =>
    options.AddPolicy("ReactApp", policy =>
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()));

builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("ReactApp");
app.UseAuthentication();
app.UseAuthorization();

// 4. Routes
// Gives you: POST /api/auth/register, POST /api/auth/login, POST /api/auth/refresh ...
app.MapGroup("/api/auth").MapIdentityApi<IdentityUser>();

// Protected route: only works with a valid token
app.MapGet("/api/me", (ClaimsPrincipal user) =>
    Results.Ok(new { email = user.Identity?.Name }))
   .RequireAuthorization();

app.Run();