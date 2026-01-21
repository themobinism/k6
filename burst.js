import http from "k6/http";
import { check, sleep } from "k6";

/* -------------------------------
   Base URL (environment level)
-------------------------------- */
const BASE_URL = "https://krishop-dev.ifarmer.asia";

export const options = {
  stages: [
    { duration: "10s", target: 5 }, // ramp up to x users
    { duration: "10s", target: 15 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // <1% request failure
    http_req_duration: ["p(95)<1000"], // 95% of requests < 1s
  },
};

export default function () {
  /* -------------------------------
    Sign in
  -------------------------------- */
  const signInUrl = `${BASE_URL}/api/v1/retailers/sign_in`;

  const signInPayload = JSON.stringify({
    phone: "+8801921040960",
    pin: "123456",
  });

  const signInHeaders = {
    "Content-Type": "application/json",
  };

  const signInRes = http.post(signInUrl, signInPayload, {
    headers: signInHeaders,
  });

  check(signInRes, {
    "sign in success": (r) => r.status === 200,
  });

  // extract access token
  const accessToken = signInRes.json("access_token");
  check(accessToken, {
    "access token exists": (t) => t !== undefined && t !== null,
  });

  /* -------------------------------
    Authenticated headers
  -------------------------------- */
  const headers = {
    token: accessToken,
    "Content-Type": "application/json",
  };

  /* -------------------------------
   Retailer Details (GET)
-------------------------------- */
  const retailerDetailsUrl = `${BASE_URL}/api/v1/retailers/retailer_details`;

  const retailerDetailsRes = http.get(retailerDetailsUrl, { headers });

  check(retailerDetailsRes, {
    "retailer details status 200": (r) => r.status === 200,
  });

  /* -------------------------------
   Homepage API (GET)
-------------------------------- */
  const homepageUrl = `${BASE_URL}/api/v1/homepage?operational_area_id=27`;

  const homepageRes = http.get(homepageUrl, { headers });

  check(homepageRes, {
    "homepage status 200": (r) => r.status === 200,
  });

  /* -------------------------------
    Community list APIs (GET)
  -------------------------------- */
  const communityUrls = [
    `${BASE_URL}/api/v2/communities/community_list?page=1&per_page=10&category=all`,
    `${BASE_URL}/api/v2/communities/community_list?page=1&per_page=10&category=ifarmer`,
    `${BASE_URL}/api/v2/communities/community_list?page=1&per_page=10&category=self`,
    `${BASE_URL}/api/v2/communities/community_list?page=1&per_page=10&category=question`,
  ];

  communityUrls.forEach((url, index) => {
    const res = http.get(url, { headers });
    check(res, {
      [`community list ${index + 1} status 200`]: (r) => r.status === 200,
    });
  });

  /* -------------------------------
    Create Order (POST)
  -------------------------------- */
  const orderUrl = `${BASE_URL}/api/v1/orders/add_order?operational_area_id=27`;

  const orderPayload = JSON.stringify({
    shop_id: 712,
    delivery_charge: "0",
    total_price: "240.0",
    total_payable: "240.0",
    discount: "560.0",
    product_json: JSON.stringify([
      { product_id: "234", quantity: 1, product_total: "240.0" },
    ]),
    primary_total: "240.0",
    payment_method: "cash_on_delivery",
    operational_area_id: 27,
  });
  const orderRes = http.post(orderUrl, orderPayload, { headers });
  check(orderRes, {
    "order created": (r) => r.status === 200 || r.status === 201,
  });

  /* -------------------------------
    Create Community Post (POST)
  -------------------------------- */
  const postUrl = `${BASE_URL}/api/v2/communities/posts`;

  const postPayload = JSON.stringify({
    description:
      "কে৬ টুল ব্যবহার করে অ্যাপ্লিকেশনের লোড টেস্টিং, পারফরম্যান্স মূল্যায়ন এবং স্কেলেবিলিটি যাচাই",
    community_feature_id: "1",
  });

  const postRes = http.post(postUrl, postPayload, { headers });
  check(postRes, {
    "post created": (r) => r.status === 200 || r.status === 201,
  });

  // simulate user think time
  // sleep(0.5);
}
