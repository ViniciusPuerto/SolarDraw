# frozen_string_literal: true

require "net/http"
require "json"
require "uri"

module Api
  # Issues Google Map Tiles API session tokens for 2D satellite tiles.
  # See https://developers.google.com/maps/documentation/tile/session_tokens
  class GoogleTilesController < ApplicationController
    CREATE_SESSION_URI = URI("https://tile.googleapis.com/v1/createSession")

    def create_session
      key = ENV.fetch("GOOGLE_MAPS_API_KEY", "").strip
      dev_key_meta =
        if Rails.env.development? && key.present?
          { debug_google_maps_key_len: key.length }
        else
          {}
        end

      if key.blank?
        return render json: { error: "GOOGLE_MAPS_API_KEY is not configured on the server" },
                      status: :service_unavailable
      end

      cache_key = "google_map_tiles_session/satellite/v1"
      cached = Rails.cache.read(cache_key)
      if cached.is_a?(Hash) && cached["session"].present?
        return render json: session_response(cached).merge(dev_key_meta)
      end

      uri = CREATE_SESSION_URI.dup
      uri.query = URI.encode_www_form("key" => key)

      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = true
      http.open_timeout = 5
      http.read_timeout = 10

      req = Net::HTTP::Post.new(uri.request_uri)
      req["Content-Type"] = "application/json"
      req.body = {
        mapType: "satellite",
        language: ENV.fetch("GOOGLE_TILES_SESSION_LANGUAGE", "en-US"),
        region: ENV.fetch("GOOGLE_TILES_SESSION_REGION", "US")
      }.to_json

      res = http.request(req)
      unless res.is_a?(Net::HTTPSuccess)
        Rails.logger.warn(
          "[GoogleTiles] createSession failed: #{res.code} #{res.body.truncate(500)}"
        )
        return render json: {
          error: "Google createSession request failed",
          status: res.code.to_i
        }, status: :bad_gateway
      end

      body =
        begin
          JSON.parse(res.body)
        rescue JSON::ParserError => e
          Rails.logger.warn("[GoogleTiles] invalid JSON from createSession: #{e.message}")
          return render json: { error: "Invalid response from Google" }, status: :bad_gateway
        end

      unless body["session"].present?
        return render json: { error: "Invalid createSession response" }, status: :bad_gateway
      end

      # Cache until shortly before Google's expiry (epoch seconds in response).
      ttl = session_cache_ttl(body["expiry"])
      Rails.cache.write(cache_key, body, expires_in: ttl)

      render json: session_response(body).merge(dev_key_meta)
    end

    private

    def session_response(body)
      {
        session: body["session"],
        expiry: body["expiry"],
        tileWidth: body["tileWidth"],
        tileHeight: body["tileHeight"],
        imageFormat: body["imageFormat"]
      }
    end

    def session_cache_ttl(expiry_epoch_str)
      default = 7.days
      return default if expiry_epoch_str.blank?

      expiry_time = Time.zone.at(expiry_epoch_str.to_i)
      # Re-fetch ~6 hours before Google's expiry; keep within [1h, 13d].
      seconds = (expiry_time - 6.hours - Time.current).to_f
      return default if seconds < 3600

      capped = [seconds, 13.days.to_f].min
      capped.seconds
    rescue StandardError
      default
    end
  end
end
