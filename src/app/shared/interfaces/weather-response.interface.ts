export interface OpenMeteoResponse {
  current: {
    temperature_2m: number;
    weather_code: number;
  };
}
