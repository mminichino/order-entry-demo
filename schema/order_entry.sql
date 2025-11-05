create table addresses
(
    address_id    bigint,
    customer_id   bigint,
    date_created  text,
    address_line1 text,
    address_line2 text,
    town_city     text,
    country_id    bigint,
    zipcode       bigint,
    region_id     bigint
);

alter table addresses
    owner to postgres;

create table card_details
(
    card_id       bigint,
    customer_id   bigint,
    card_type     text,
    card_number   bigint,
    expiry_date   text,
    is_valid      bigint,
    security_code bigint
);

alter table card_details
    owner to postgres;

create table countries
(
    country_id    bigint,
    country_name  text,
    country_code  text,
    nls_territory text
);

alter table countries
    owner to postgres;

create table customers
(
    customer_id      bigint,
    cust_first_name  text,
    cust_last_name   text,
    nls_language     text,
    nls_territory    text,
    credit_limit     double precision,
    cust_email       text,
    account_mgr_id   bigint,
    customer_since   text,
    customer_class   text,
    suggestions      text,
    dob              text,
    mailshot         bigint,
    partner_mailshot bigint,
    phone_number     text,
    address_line1    text,
    address_line2    text,
    address_line3    text,
    town_city        text,
    country_id       bigint,
    zipcode          bigint,
    region_id        bigint
);

alter table customers
    owner to postgres;

create table inventories
(
    product_id       bigint,
    warehouse_id     bigint,
    quantity_on_hand bigint,
    restock_level    bigint,
    max_stock_level  bigint,
    reorder_quantity bigint
);

alter table inventories
    owner to postgres;

create table logon
(
    logon_id       bigint,
    customer_id    bigint,
    logon_date     text,
    logon_duration bigint
);

alter table logon
    owner to postgres;

create table order_items
(
    order_id           bigint,
    line_item_id       bigint,
    product_id         bigint,
    unit_price         double precision,
    quantity           bigint,
    dispatch_date      text,
    return_date        text,
    gift_wrap          text,
    condition          text,
    supplier_id        bigint,
    estimated_delivery text
);

alter table order_items
    owner to postgres;

create table orders
(
    order_id              bigint,
    order_date            text,
    order_mode            text,
    customer_id           bigint,
    order_status          bigint,
    order_total           double precision,
    sales_rep_id          bigint,
    promotion_id          double precision,
    warehouse_id          bigint,
    delivery_type         text,
    cost_of_delivery      double precision,
    wait_till_complete_yn text,
    billing_address_id    bigint,
    delivery_address_id   bigint,
    payment_method_code   text
);

alter table orders
    owner to postgres;

create table product_categories
(
    category_id          bigint,
    category_name        text,
    category_description text,
    parent_category_id   double precision
);

alter table product_categories
    owner to postgres;

create table product_information
(
    product_id          bigint,
    product_description text,
    warranty_period     text,
    external_url        text,
    other_details       text
);

alter table product_information
    owner to postgres;

create table products
(
    product_id          bigint,
    product_name        text,
    product_description text,
    category_id         bigint,
    weight_class        bigint,
    warranty_period     text,
    supplier_id         bigint,
    product_status      text,
    list_price          double precision,
    min_price           double precision,
    catalog_url         text,
    date_added          text
);

alter table products
    owner to postgres;

create table promotions
(
    promotion_id          bigint,
    promotion_name        text,
    promotion_start_date  text,
    promotion_end_date    text,
    promotion_description text,
    promotion_cost        double precision
);

alter table promotions
    owner to postgres;

create table regions
(
    region_id    bigint,
    region_name  text,
    country_id   bigint,
    nls_language text
);

alter table regions
    owner to postgres;

create table warehouses
(
    warehouse_id    bigint,
    warehouse_name  text,
    location_id     bigint,
    wh_geo_location text
);

alter table warehouses
    owner to postgres;

ALTER TABLE addresses ADD PRIMARY KEY (address_id);
ALTER TABLE card_details ADD PRIMARY KEY (card_id);
ALTER TABLE countries ADD PRIMARY KEY (country_id);
ALTER TABLE customers ADD PRIMARY KEY (customer_id);
-- ALTER TABLE inventories ADD PRIMARY KEY (product_id, warehouse_id);
ALTER TABLE logon ADD PRIMARY KEY (logon_id);
ALTER TABLE order_items ADD PRIMARY KEY (order_id, line_item_id);
ALTER TABLE orders ADD PRIMARY KEY (order_id);
ALTER TABLE product_categories ADD PRIMARY KEY (category_id);
ALTER TABLE product_information ADD PRIMARY KEY (product_id);
ALTER TABLE products ADD PRIMARY KEY (product_id);
ALTER TABLE promotions ADD PRIMARY KEY (promotion_id);
ALTER TABLE regions ADD PRIMARY KEY (region_id);
ALTER TABLE warehouses ADD PRIMARY KEY (warehouse_id);
