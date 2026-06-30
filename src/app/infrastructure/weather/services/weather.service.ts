import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { WEATHER } from 'src/app/core/constants/weather.constants';
import { OpenMeteoResponse } from 'src/app/shared/interfaces/weather-response.interface';
import { Weather } from 'src/app/shared/interfaces/weather.interface';
import { getWeatherDescription } from 'src/app/core/helpers/weather.helper';

@Injectable({
  providedIn: 'root',
})
export class WeatherService {
  constructor(private readonly http: HttpClient) {}

  async getWeather(latitude: number, longitude: number): Promise<Weather | null> {
    try {
      const params = {
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        current: WEATHER.CURRENT,
        timezone: 'auto',
      };

      const response = await firstValueFrom(
        this.http
          .get<OpenMeteoResponse>(environment.weather.apiUrl, { params })
          .pipe(timeout(10_000)),
      );

      return {
        temperature: response.current.temperature_2m,
        weatherCode: response.current.weather_code,
        description: getWeatherDescription(response.current.weather_code),
      };
    } catch {
      return null;
    }
  }
}
