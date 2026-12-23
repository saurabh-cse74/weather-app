// Representative town coordinates, not district-wide averages. Optional search aliases follow the town.
const rows = `Agra|27.18|78.01
Aligarh|27.9|78.08
Ambedkar Nagar|26.44|82.54|Akbarpur
Amethi|26.21|81.49|Gauriganj
Amroha|28.9|78.47
Auraiya|26.47|79.51
Ayodhya|26.8|82.2||Faizabad
Azamgarh|26.07|83.19
Baghpat|28.94|77.22
Bahraich|27.57|81.59
Ballia|25.76|84.15
Balrampur|27.43|82.18
Banda|25.48|80.34
Barabanki|26.93|81.19
Bareilly|28.37|79.43
Basti|26.8|82.73
Bhadohi|25.33|82.47|Gyanpur|Sant Ravidas Nagar
Bijnor|29.37|78.13
Budaun|28.04|79.13||Badaun
Bulandshahr|28.41|77.85
Chandauli|25.26|83.27
Chitrakoot|25.21|80.91|Karwi
Deoria|26.5|83.78
Etah|27.56|78.66
Etawah|26.79|79.02
Farrukhabad|27.39|79.58|Fatehgarh
Fatehpur|25.93|80.81
Firozabad|27.16|78.4
Gautam Buddha Nagar|28.47|77.5|Greater Noida|Gautam Buddh Nagar
Ghaziabad|28.67|77.45
Ghazipur|25.58|83.58
Gonda|27.13|81.96
Gorakhpur|26.76|83.37
Hamirpur|25.96|80.15
Hapur|28.73|77.78
Hardoi|27.39|80.13
Hathras|27.6|78.05
Jalaun|25.99|79.45|Orai
Jaunpur|25.75|82.68
Jhansi|25.45|78.57
Kannauj|27.05|79.92
Kanpur Dehat|26.37|79.96|Akbarpur
Kanpur Nagar|26.45|80.33|Kanpur
Kasganj|27.81|78.65
Kaushambi|25.53|81.38|Manjhanpur
Kushinagar|26.9|83.98|Padrauna
Lakhimpur Kheri|27.95|80.78|Lakhimpur
Lalitpur|24.69|78.41
Lucknow|26.85|80.95
Maharajganj|27.14|83.56||Mahrajganj
Mahoba|25.29|79.87
Mainpuri|27.23|79.03
Mathura|27.49|77.67
Mau|25.94|83.56
Meerut|28.98|77.71
Mirzapur|25.15|82.58
Moradabad|28.84|78.77
Muzaffarnagar|29.47|77.71
Pilibhit|28.63|79.8
Pratapgarh|25.92|81.99|Bela
Prayagraj|25.44|81.85||Allahabad
Raebareli|26.23|81.24||Rae Bareli
Rampur|28.81|79.03
Saharanpur|29.97|77.55
Sambhal|28.39|78.62|Bahjoi
Sant Kabir Nagar|26.77|83.07|Khalilabad
Shahjahanpur|27.88|79.91
Shamli|29.45|77.31
Shravasti|27.7|81.93|Bhinga|Shrawasti
Siddharthnagar|27.3|83.09|Naugarh|Siddharth Nagar
Sitapur|27.57|80.68
Sonbhadra|24.69|83.07|Robertsganj|Sonebhadra
Sultanpur|26.26|82.07
Unnao|26.55|80.49
Varanasi|25.32|82.97||Banaras Kashi`;
export default rows.split("\n").map((line) => {
  const [name, lat, lon, town, aliases = ""] = line.split("|");
  return {
    name,
    id: name.toLowerCase().replaceAll(" ", "-"),
    lat: +lat,
    lon: +lon,
    town: town || name,
    aliases,
  };
});
