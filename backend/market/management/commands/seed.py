"""Idempotent start-up data: categories, seller plans, the first admin, and (optionally) demo listings.

    python manage.py seed            # catalogue + admin from DJANGO_SUPERUSER_EMAIL / _PASSWORD
    python manage.py seed --demo     # also adds clearly-labelled demo sellers and listings
"""
import os
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from market.models import Category, Listing, SellerProfile, SubscriptionPlan

IMG = "/img/3d/{}.webp"

CATEGORIES = [
    ("alfalfa-hay", "Alfalfa Hay", "لوسرن", "Protein-rich lucerne hay for dairy herds and horses, baled green and leafy."),
    ("wheat-straw", "Wheat Straw", "توڑی / بھوسہ", "Chopped and baled wheat straw (toori) — the everyday roughage for cattle and buffalo."),
    ("rice-straw", "Rice Straw", "پرالی", "Baled paddy straw for feed, bedding and mushroom growing, in domestic and export bales."),
    ("corn-silage", "Corn Silage", "مکئی کا سائلیج", "Fermented maize silage in wrapped bales and bunker loads for high-yield dairy rations."),
    ("peanut-haulm", "Peanut Haulm", "مونگ پھلی کا بھوسہ", "Groundnut haulm from the Potohar belt — a palatable legume fodder for sheep and goats."),
    ("chickpea-straw", "Chickpea Straw", "چنے کا بھوسہ", "Fine chickpea straw (missa bhusa) from Thal, valued for small ruminants."),
]

PLANS = [
    ("basic", "Basic", "For a single farm selling a few lots each season.", 1500, 15000, 10, 1, False,
     ["10 live listings", "Seller profile page", "WhatsApp and call buttons", "Order management"]),
    ("standard", "Standard", "For traders with stock moving every week.", 3500, 35000, 30, 2, False,
     ["30 live listings", "Higher placement in search", "Wholesale price tiers", "Export enquiries"]),
    ("premium", "Premium", "For large suppliers and exporters.", 7500, 75000, 100, 3, True,
     ["100 live listings", "Top placement in search", "Premium seller badge", "Priority support"]),
]

DEMO_SELLERS = [
    ("demo.ravi@hayfeed.pk", "Demo — Ravi Agri Farms", "Okara", "Okara", "Punjab", True),
    ("demo.thal@hayfeed.pk", "Demo — Thal Fodder Traders", "Bhakkar", "Bhakkar", "Punjab", False),
    ("demo.indus@hayfeed.pk", "Demo — Indus Silage Co.", "Hyderabad", "Hyderabad", "Sindh", True),
]

# seller index, category slug, title, unit, price, stock, min, bale kg, delivery, export, wholesale (price, from)
DEMO_LISTINGS = [
    (0, "alfalfa-hay", "Demo lot — second-cut alfalfa hay, small bales", "bale", 1450, 1200, 20, 25, True, True, (1350, 200)),
    (0, "wheat-straw", "Demo lot — clean wheat straw, machine baled", "bale", 620, 3000, 50, 20, True, False, (580, 500)),
    (1, "chickpea-straw", "Demo lot — Thal chickpea straw, hand sorted", "bale", 900, 800, 25, 18, False, False, None),
    (1, "peanut-haulm", "Demo lot — peanut haulm, sun dried", "bale", 780, 600, 20, 15, True, False, None),
    (2, "corn-silage", "Demo lot — wrapped corn silage bales", "bale", 9500, 240, 4, 450, True, False, (9000, 40)),
    (2, "rice-straw", "Demo lot — export-pressed rice straw", "ton", 18500, 160, 5, None, True, True, (17500, 40)),
]


class Command(BaseCommand):
    help = "Create the catalogue, seller plans, the first admin and optional demo data."

    def add_arguments(self, parser):
        parser.add_argument("--demo", action="store_true", help="Add demo sellers and listings.")

    def handle(self, *args, **options):
        for order, (slug, name, urdu, description) in enumerate(CATEGORIES):
            Category.objects.get_or_create(
                slug=slug,
                defaults=dict(name=name, name_urdu=urdu, description=description, image=IMG.format(slug), sort_order=order),
            )
        for key, name, description, monthly, yearly, limit, rank, badge, features in PLANS:
            SubscriptionPlan.objects.get_or_create(
                key=key,
                defaults=dict(
                    name=name, description=description, price_monthly=monthly, price_yearly=yearly,
                    listing_limit=limit, visibility_rank=rank, featured_badge=badge, features=features,
                ),
            )
        self.stdout.write("Catalogue and plans are in place.")

        self._admin()
        if options["demo"]:
            self._demo()

    def _admin(self):
        User = get_user_model()
        email = os.environ.get("DJANGO_SUPERUSER_EMAIL", "").strip().lower()
        password = os.environ.get("DJANGO_SUPERUSER_PASSWORD", "")
        if not email or not password:
            return
        if User.objects.filter(email=email).exists():
            return
        User.objects.create_superuser(email=email, password=password, full_name="Administrator")
        self.stdout.write(f"Admin account created for {email}.")

    def _demo(self):
        User = get_user_model()
        sellers = []
        for email, business, city, district, province, verified in DEMO_SELLERS:
            user, _ = User.objects.get_or_create(email=email, defaults={"full_name": business})
            seller, _ = SellerProfile.objects.get_or_create(
                user=user,
                defaults=dict(
                    business_name=business, owner_name="Demo seller", phone="+92 300 0000000",
                    whatsapp="+92 300 0000000", email=email, city=city, district=district, province=province,
                    bio="Demo seller profile created by the seed command. Remove it before launch.",
                    verification_status="verified" if verified else "pending",
                    plan_status="trial", trial_ends_date=timezone.localdate() + timedelta(days=3650),
                    export_ready=verified,
                ),
            )
            sellers.append(seller)

        for index, slug, title, unit, price, stock, minimum, bale, delivery, export, wholesale in DEMO_LISTINGS:
            seller = sellers[index]
            Listing.objects.get_or_create(
                title=title,
                seller=seller,
                defaults=dict(
                    category=Category.objects.get(slug=slug),
                    description="Demo listing created by the seed command so the marketplace is not empty "
                    "on first run. Replace it with real stock before launch.",
                    images=[IMG.format(slug)], unit=unit, unit_price=price, quantity_available=stock,
                    min_order_quantity=minimum, bale_weight_kg=bale, city=seller.city, district=seller.district,
                    province=seller.province, packaging_type="Baled", moisture_level="Below 14%",
                    delivery_available=delivery, export_available=export, status="active",
                    wholesale_price=wholesale[0] if wholesale else None,
                    wholesale_min_qty=wholesale[1] if wholesale else None,
                ),
            )
        self.stdout.write("Demo sellers and listings are in place.")
