# Be sure to restart your server when you modify this file.
#
# Read more: https://github.com/cyu/rack-cors

cors_origins =
  ENV["CORS_ORIGINS"].to_s.split(",").map(&:strip).reject(&:blank?)

cors_origins =
  if Rails.env.production?
    if cors_origins.empty?
      Rails.logger.warn(
        "[CORS] CORS_ORIGINS is unset or empty in production; browser cross-origin requests will not receive CORS headers."
      )
      []
    else
      cors_origins
    end
  else
    cors_origins.presence || ["http://localhost:5173"]
  end

if cors_origins.any?
  Rails.application.config.middleware.insert_before 0, Rack::Cors do
    allow do
      origins(*cors_origins)

      resource "*",
        headers: :any,
        methods: [:get, :post, :put, :patch, :delete, :options, :head]
    end
  end
end
