import cloudscraper
from bs4 import BeautifulSoup
import json
import time
import random

BASE_URL = "https://www.obi.ru"
SEARCH_URL = "https://www.obi.ru/search/?text={}"

def parse_obi(query, limit=10):
    scraper = cloudscraper.create_scraper()
    url = SEARCH_URL.format(query.replace(' ', '%20'))
    headers = {"User-Agent": "Mozilla/5.0"}
    try:
        resp = scraper.get(url, headers=headers, timeout=15)
        if resp.status_code != 200:
            print(f"Ошибка {resp.status_code} для {query}")
            return []
        soup = BeautifulSoup(resp.text, 'html.parser')
        # Селекторы нужно уточнить по реальной структуре ОБИ (могут меняться)
        items = soup.select('.product-tile')  # пример
        products = []
        for item in items[:limit]:
            name_tag = item.select_one('.product-tile__title')
            price_tag = item.select_one('.product-tile__price')
            link_tag = item.select_one('a')
            img_tag = item.select_one('img')
            if name_tag and price_tag:
                name = name_tag.text.strip()
                price_str = price_tag.text.strip().replace(' ', '').replace('₽', '')
                try:
                    price = int(float(price_str))
                except:
                    price = 0
                link = link_tag.get('href') if link_tag else ''
                if link and not link.startswith('http'):
                    link = BASE_URL + link
                img = img_tag.get('src') if img_tag else ''
                products.append({"name": name, "price": price, "url": link, "image": img, "rating": 4.0})
        return products
    except Exception as e:
        print(f"Ошибка: {e}")
        return []

# Пример использования
if __name__ == "__main__":
    goods = parse_obi("обои", 5)
    print(json.dumps(goods, indent=2, ensure_ascii=False))