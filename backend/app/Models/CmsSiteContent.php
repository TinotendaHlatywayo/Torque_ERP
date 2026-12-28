<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsSiteContent extends Model
{
    private const HERO_SLIDE_COUNT = 10;

    protected $fillable = [
        'key',
        'content',
        'published_content',
        'version',
        'published_version',
        'published_at',
        'updated_by',
    ];

    protected $casts = [
        'content' => 'array',
        'published_content' => 'array',
        'published_at' => 'datetime',
        'version' => 'integer',
        'published_version' => 'integer',
    ];

    public static function defaults(): array
    {
        $defaults = [
            'brand_name' => 'Taziva Motor Spares',
            'logo_alt' => 'Taziva Motor Spares',
            'header_note' => 'Taziva Motor Spares · Genuine parts from our Rusape branch',
            'header_promo' => 'Pay on collection · Order online',
            'customer_login_label' => 'Customer login',
            'team_login_label' => 'Team sign in',
            'footer_about' => 'Browse genuine motor spares, reserve short-stock parts, and order online for collection from our Rusape branch.',
            'footer_copyright' => 'Taziva Motor Spares',
            'social_whatsapp_url' => '',
            'social_facebook_url' => '',
            'social_instagram_url' => '',
            'home_meta_title' => 'Taziva Motor Spares | Motor Spares & Workshop Support',
            'home_meta_description' => 'Browse genuine motor spares with photos, descriptions and prices, then order online or reserve stock.',
            'home_eyebrow' => 'TMS · Rusape',
            'home_heading' => 'The right part.',
            'home_heading_accent' => 'The right price.',
            'home_intro' => 'Browse motor spares with clear photos, descriptions and prices. Order online for collection or reserve short-stock parts in minutes.',
            'home_search_title' => 'What are you looking for?',
            'home_search_subtitle' => 'Search the live TMS branch catalogue.',
            'home_search_placeholder' => 'Try filters, brakes, spark plugs...',
            'home_shop_button' => 'Shop all spares',
            'home_account_button' => 'Create a customer account',
            'home_benefit_one_title' => 'Genuine branch stock',
            'home_benefit_one_body' => 'Every listing comes from the active TMS catalogue.',
            'home_benefit_two_title' => 'Collect locally',
            'home_benefit_two_body' => 'Order online and pay when you collect from Rusape.',
            'home_benefit_three_title' => 'Short-stock reservations',
            'home_benefit_three_body' => 'Hold selected parts for up to {minutes} minutes.',
            'home_browse_eyebrow' => 'Browse the catalogue',
            'home_browse_heading' => 'Shop by category',
            'home_featured_eyebrow' => 'Popular spares',
            'home_featured_heading' => 'Ready for the road',
            'about_meta_title' => 'About Us | Taziva Motor Spares',
            'about_meta_description' => 'Learn how Taziva Motor Spares supports drivers and workshops with motor spares and local service in Rusape.',
            'about_eyebrow' => 'About TMS',
            'about_heading' => 'Parts and workshop support you can count on.',
            'about_intro' => 'Taziva Motor Spares brings parts enquiries, online ordering and workshop support together in one place for drivers and fleets in Rusape and beyond.',
            'about_approach_eyebrow' => 'Our approach',
            'about_approach_heading' => 'Fitment first, price clearly.',
            'about_approach_body_one' => 'Tell us what vehicle you drive and what it needs. We help confirm the right part, show the current catalogue price, and give you a simple way to order or reserve.',
            'about_approach_body_two' => 'Our online store is connected to the same TMS stock system used by the branch, so customers see live product information instead of a static catalogue.',
            'about_next_heading' => 'Find the part you need.',
            'services_meta_title' => 'Services | Taziva Motor Spares',
            'services_meta_description' => 'Explore parts guidance, workshop support and online ordering services from Taziva Motor Spares in Rusape.',
            'services_eyebrow' => 'Our services',
            'services_heading' => 'Keep your vehicle moving.',
            'services_intro' => 'From a quick part enquiry to workshop planning, TMS helps you choose the right next step for your vehicle.',
            'service_one_title' => 'Brake checks',
            'service_one_body' => 'Ask about pad condition, disc wear and the right replacement set for your vehicle.',
            'service_two_title' => 'Routine servicing',
            'service_two_body' => 'Plan oil, filter and basic maintenance needs with guidance from the TMS team.',
            'service_three_title' => 'Diagnostics enquiries',
            'service_three_body' => 'Share symptoms or part numbers and get help narrowing down the likely cause.',
            'service_four_title' => 'Suspension and steering',
            'service_four_body' => 'Source shocks, mounts and related parts for stable handling on local roads.',
            'service_five_title' => 'Fitment support',
            'service_five_body' => 'Confirm vehicle details before you buy so you order the correct part the first time.',
            'service_six_title' => 'Online parts ordering',
            'service_six_body' => 'Browse published stock, add parts to your cart, and collect from the branch.',
            'services_enquiry_eyebrow' => 'Workshop enquiries',
            'services_enquiry_heading' => 'Need help choosing a part or planning a visit?',
            'services_enquiry_body' => 'Send your vehicle details, the part number or a description of the issue. The team can help confirm availability and the best way to proceed.',
            'contact_meta_title' => 'Contact Us | Taziva Motor Spares',
            'contact_meta_description' => 'Contact Taziva Motor Spares for fitment help, parts enquiries and workshop support in Rusape.',
            'contact_eyebrow' => 'Contact us',
            'contact_heading' => 'Tell us what you need.',
            'contact_intro' => 'Send a part number, vehicle detail or service question. We will help you find the right next step.',
            'contact_location_title' => 'Location',
            'contact_location_body' => 'Engen Service Station, Rusape, Zimbabwe. Look for Taziva Motor Spares at the Engen Service Station.',
            'contact_hours_title' => 'Opening hours',
            'contact_hours_body' => "Contact the team to confirm today's hours and collection times.",
            'contact_phone_title' => 'Phone and WhatsApp',
            'contact_phone_body' => 'Use the enquiry form below and include the best number to reach you.',
            'contact_email_title' => 'Email',
            'contact_email_body' => 'No public contact email is configured yet. The form will prepare your message locally.',
            'contact_form_heading' => 'Parts and service enquiry',
            'contact_form_intro' => 'Add as much detail as you can: make, model, year, part number or a photo reference.',
            'products_meta_title' => 'Motor Spares | Taziva Motor Spares',
            'products_meta_description' => 'Browse published motor spares with live branch prices and images.',
            'products_heading' => 'Motor spares in stock',
            'products_intro' => 'Browse the live TMS catalogue and order for collection.',
            'cart_meta_title' => 'Your Cart | Taziva Motor Spares',
            'cart_meta_description' => 'Review your motor spares order before collection.',
            'cart_heading' => 'Your cart',
            'account_meta_title' => 'My Account | Taziva Motor Spares',
            'account_meta_description' => 'View your online orders and reservations.',
            'account_heading' => 'My account',
            'login_meta_title' => 'Team Sign In | TMS',
            'login_meta_description' => 'Sign in to your TMS customer account, branch workspace or platform.',
            'signup_meta_title' => 'Create Account | Taziva Motor Spares',
            'signup_meta_description' => 'Create a TMS customer account to order online and track reservations.',
            'logo_media_id' => null,
            'favicon_media_id' => null,
            'home_hero_media_id' => null,
            'about_media_id' => null,
            'services_media_id' => null,
            'contact_media_id' => null,
            'insurance_media_id' => '/images/site/insurance-cover.jpg',
            'home_tile_1_media_id' => '/images/ai_images/car-care-kit.jpg',
            'home_tile_2_media_id' => '/images/ai_images/ac-compressor.jpg',
            'home_tile_3_media_id' => '/images/ai_images/car-battery.jpg',
            'home_tile_4_media_id' => '/images/ai_images/bonnet.jpg',
            'home_part_fallback_media_id' => '/images/ai_images/brake-pad-set.jpg',
            'home_image_fallback_media_id' => '/images/site/shop-interior.jpg',
            'home_tile_1_alt' => 'Taziva Motor Spares tile 1',
            'home_tile_2_alt' => 'Taziva Motor Spares tile 2',
            'home_tile_3_alt' => 'Taziva Motor Spares tile 3',
            'home_tile_4_alt' => 'Taziva Motor Spares tile 4',
            'home_part_fallback_alt' => 'Brake pad set fallback',
            'home_image_fallback_alt' => 'Shop interior fallback',
            'home_globe_product_slugs' => '',
            'home_hero_image_alt' => 'Brake pads ready for collection',
            'about_image_alt' => 'Taziva Motor Spares team and workshop',
            'services_image_alt' => 'Motor spares and workshop support',
            'contact_image_alt' => 'Contact Taziva Motor Spares',
            'insurance_image_alt' => 'CredSure Insurance cover from Taziva Motor Spares',
            'home_find_part' => 'FIND PART',
            'home_shop_now' => 'SHOP NOW',
            'home_explore_insurance' => 'EXPLORE INSURANCE',
            'home_log_in' => 'LOG IN',
            'home_stats_car_parts' => '500+ car parts & accessories',
            'home_stats_insurance_lines' => '10+ insurance lines',
            'home_stats_insurance_agent' => 'CredSure insurance agent',
            'home_categories_heading' => 'Start with what you drive.',
            'home_categories_intro' => 'Shops, fleets and drivers rely on a quick match and a part they can trust. Pick a category and narrow it down.',
            'home_tile_most_asked_for' => 'MOST ASKED FOR',
            'home_tile_most_asked_for_note' => 'Live price and branch stock',
            'home_tile_quick_match' => 'QUICK MATCH',
            'home_tile_quick_match_note' => 'Checked against branch stock',
            'home_tile_service_range' => 'SERVICE RANGE',
            'home_tile_service_range_note' => 'Service and workshop parts',
            'home_tile_also_stocked' => 'ALSO STOCKED',
            'home_tile_also_stocked_note' => 'Browse the full catalogue',
            'home_diagnose' => 'DIAGNOSE',
            'home_symptom_heading' => 'What\'s your car doing?',
            'home_symptom_intro' => 'Pick the symptom to see parts worth checking. A mechanic should confirm the fault before you buy.',
            'home_symptom_order_note' => 'Parts worth checking, in order. Ask a mechanic to confirm the fault before you buy.',
            'home_view_part' => 'View part',
            'home_symptom_help' => 'Not sure which part fits your car?',
            'home_ask_team' => 'Ask our team →',
            'home_find_by_area' => 'FIND BY AREA',
            'home_problem_heading' => 'Where is the problem?',
            'home_problem_intro' => 'Tap a spot on the car to see the parts we list for it.',
            'home_pick_a_spot' => 'Pick a spot',
            'home_loading_parts' => 'Loading parts...',
            'home_quote' => 'Quote',
            'home_shelf_heading' => 'A look at what we stock.',
            'home_shop_heading' => 'Browse the whole shop.',
            'home_shop_intro' => 'Every part we list, in one place. Narrow it down by category, check fitment, choose collection or delivery, and keep your cart as you move around the site.',
            'home_full_catalogue' => 'THE FULL CATALOGUE',
            'home_open_the_shop' => 'OPEN THE SHOP →',
            'home_in_stock_only' => 'IN-STOCK ONLY',
            'home_shop_search' => 'Search by part name, reference or vehicle',
            'home_shop_reserve' => 'Reserve stock before you travel',
            'home_shop_quote' => 'Ask the branch for a quote',
            'home_shop_see_all_categories' => 'See all categories →',
            'home_insurance_heading' => 'Cover for your vehicle and business.',
            'home_insurance_intro' => 'Taziva Motor Spares is an insurance agent for CredSure. Ask the branch about cover for your vehicle, home, business, farm, cargo or health.',
            'home_insurance_talk_to_branch' => 'TALK TO THE BRANCH',
            'home_insurance_ask_about' => 'Ask about this cover →',
            'home_steps_heading' => 'From search to collection.',
            'home_step_search' => '01 / Search',
            'home_step_search_note' => 'Type a part name, reference or the symptoms you are chasing. We match against real catalogue entries.',
            'home_step_check_fit' => '02 / Check the fit',
            'home_step_check_fit_note' => 'Open a part to see specifications, references and the vehicles it is commonly fitted to.',
            'home_step_add_to_cart' => '03 / Add to cart',
            'home_step_add_to_cart_note' => 'Build your list with live prices. Low-stock items are flagged before you commit.',
            'home_step_collect_at_branch' => '04 / Collect at your branch',
            'home_step_collect_at_branch_note' => 'Reserve your list and receive a real order reference. Your branch confirms the stock and holds it for you.',
            'home_contact_heading' => 'Need a hand finding the right part?',
            'home_contact_intro' => 'Search by name, or browse the full catalogue.',
            'home_contact_search' => 'SEARCH PARTS',
            'home_browse_all_parts' => 'BROWSE ALL PARTS',
            'home_fits_heading' => 'Often fitted to',
            'home_fits_note' => 'Always confirm fitment with the branch before fitting.',
            'home_add_to_cart' => 'ADD TO CART',
            'home_ask_your_branch' => 'ASK YOUR BRANCH',
            'home_hold_one_part' => 'HOLD ONE PART',
            'home_related_heading' => 'Often fitted together',
            'home_order_placed' => 'Order placed',
            'home_continue_browsing' => 'CONTINUE BROWSING',
            'home_cart_empty' => 'Your cart is empty',
            'home_cart_empty_note' => 'Add a genuine part from the catalogue and reserve it for collection at your branch.',
            'home_find_a_part' => 'FIND A PART',
            'home_subtotal' => 'Subtotal',
            'home_placing_order' => 'PLACING ORDER',
            'home_reserve_for_collection' => 'RESERVE FOR COLLECTION',
            'home_view_cart' => 'VIEW CART',
            'home_loading' => 'Loading...',
            'home_from' => 'from',
            'home_reserve_collect_note' => 'Reserve your list and collect at your branch. Stock is confirmed before collection.',
            'home_low_stock_left' => 'Only {n} left',
            'home_see_all_parts' => 'See all {n} parts',
            'home_order_reference' => 'Your order reference is {n}. Your branch will confirm collection details.',
            'home_hold_minutes' => 'Your branch confirms stock and collection details. Holds last {minutes} minutes.',
            'shop_category_catalogue' => 'Category catalogue',
            'shop_taziva_marketplace' => 'Taziva marketplace',
            'shop_search_label' => 'Search the catalogue',
            'shop_find' => 'Find',
            'nav_home' => 'Home',
            'nav_shop' => 'Shop',
            'shop_find_parts_heading' => 'Find parts for your vehicle',
            'shop_any_make' => 'Any make',
            'shop_any_model' => 'Any model',
            'shop_any_year' => 'Any year',
            'shop_clear' => 'Clear',
            'shop_vehicle_note' => 'Showing parts that fit {vehicleLabel}. Change or clear the vehicle at any time.',
            'shop_select_vehicle_hint' => 'Select make, model and year to narrow the catalogue to parts that fit.',
            'shop_all_products' => 'All products',
            'shop_in_stock_only' => 'In stock only',
            'shop_sort' => 'Sort',
            'shop_sort_name_az' => 'Name A-Z',
            'shop_sort_price_low_high' => 'Price low-high',
            'shop_sort_price_high_low' => 'Price high-low',
            'shop_sort_newest' => 'Newest',
            'shop_previous' => 'Previous',
            'shop_next' => 'Next',
            'shop_page_of' => 'Page {page} of {lastPage}',
            'shop_query_note' => ' for “{query}”',
            'shop_fitting_vehicle' => ' fitting {vehicleLabel}',
            'shop_result' => 'result',
            'shop_results' => 'results',
            'product_category' => 'Category',
            'product_back_to_shop' => 'Back to shop',
            'product_reserve_this_part' => 'Reserve this part instead',
            'product_add_to_cart' => 'Add to cart',
            'product_buy_now' => 'Buy now',
            'product_available_to_order' => 'Available to order',
            'product_reserve_eligible' => 'Reserve eligible',
            'product_checkout_account' => 'Checkout with your TMS account',
            'product_collect_from' => 'Collect from {branchName}',
            'product_pay_on_collection' => 'Pay when you collect your order',
            'product_you_may_also_need' => 'You may also need',
            'product_related_spares' => 'Related spares',
            'product_see_all_products' => 'See all products',
            'product_save_for_later' => 'Save for later',
            'product_saved_for_later' => 'Saved for later',
            'product_description' => 'Description',
            'product_fits_these_vehicles' => 'Fits these vehicles',
            'product_oem_references' => 'OEM references',
            'product_online_price' => 'Online price',
            'product_quantity' => 'Quantity',
            'cms_page' => 'Page',
            'contact_rusape_branch' => 'Rusape branch',
            'about_info_catalogue' => 'Catalogue',
            'about_info_live' => 'Live',
            'about_info_collection' => 'Collection',
            'about_info_local' => 'Local',
            'about_info_payments' => 'Payments',
            'about_info_on_collection' => 'On collection',
            'about_standards_eyebrow' => 'What we stand for',
            'about_standards_heading' => 'Practical help, not sales noise.',
            'about_standards_body' => 'The storefront is built around the details that stop a wrong part being ordered.',
            'about_value_1_title' => 'Quality-focused sourcing',
            'about_value_1_body' => 'Parts selected with reliability and fitment in mind.',
            'about_value_2_title' => 'Local guidance',
            'about_value_2_body' => 'A real team to help with vehicle and part details.',
            'about_value_3_title' => 'Easy collection',
            'about_value_3_body' => 'Order online and collect from the branch counter.',
            'about_value_4_title' => 'Transparent buying',
            'about_value_4_body' => 'Clear names, photos, descriptions and prices.',
            'about_next_step' => 'Next step',
            'about_search_hint' => 'Search stock, confirm the details, then collect from the branch.',
            'about_get_in_touch' => 'Get in touch',
            'nav_browse_products' => 'Browse products',
            'services_branch' => 'Workshop support · Rusape',
            'services_request_assistance' => 'Request assistance',
            'services_support_menu' => 'Support menu',
            'services_support_heading' => 'What the team can help with.',
            'services_support_body' => 'Every enquiry starts with the vehicle, the part and the outcome you need.',
            'insurance_meta_title' => 'Insurance | Taziva Motor Spares',
            'insurance_meta_description' => 'Insurance cover through Taziva Motor Spares, an agent for CredSure Insurance: motor, home, credit, bonds, marine, farming and health.',
            'insurance_eyebrow' => 'Insurance agency',
            'insurance_heading' => 'Cover that moves with your life and your business.',
            'insurance_intro' => 'Taziva Motor Spares is an agent for CredSure Insurance. That means one local team for motor, home, business, marine, farming and health cover - and someone to call when you need to claim.',
            'insurance_branch' => 'CredSure Insurance agent · Rusape',
            'insurance_authorised_agent' => 'Authorised agent',
            'insurance_credsure_insurance' => 'CredSure Insurance',
            'insurance_insurer_blurb' => 'A Zimbabwean insurer serving clients since 1965, with underwriting management, credit insurance and health divisions.',
            'insurance_visit_credsure' => 'Visit credsure.co.zw',
            'insurance_explore_cover' => 'Explore cover',
            'insurance_request_quote' => 'Request a quote',
            'insurance_what_we_arrange' => 'What we arrange',
            'insurance_cover_heading' => '10+ lines of cover.',
            'insurance_cover_intro' => 'Start with the risk, not the product name. We will point you to the right line and explain what it does and does not cover.',
            'insurance_view_cover' => 'View cover',
            'insurance_how_it_works' => 'How it works',
            'insurance_how_it_works_heading' => 'A local agent between you and the insurer.',
            'insurance_step_one_title' => 'Tell us what matters',
            'insurance_step_one_body' => 'Bring the vehicle, business, cargo, farm or family details. We help you work out which cover actually fits.',
            'insurance_step_two_title' => 'We place it with CredSure',
            'insurance_step_two_body' => 'As an agent we prepare the request and place the cover with CredSure Insurance, the underwriter.',
            'insurance_step_three_title' => 'Stay supported',
            'insurance_step_three_body' => 'Keep one point of contact for renewals, changes and claims guidance instead of chasing a call centre.',
            'insurance_note_regulated' => 'Regulated insurer',
            'insurance_note_claims' => 'Claims paperwork support',
            'insurance_note_person' => 'A real person to talk to',
            'insurance_quote_heading' => 'Tell us what you need covered.',
            'insurance_quote_body' => 'Fill in the form and we will prepare a request for the branch team. The more detail you give - vehicle, business or cargo value, farm size, family members - the faster a quote comes back.',
            'insurance_policy_note' => 'Already have a policy? Use the form and say "existing policy" so we can help with a change or a claim.',
            'about_from_price' => 'from {item.price}',
            'contact_rusape_engen_service_station' => 'Rusape · Engen Service Station',
            'contact_whatsapp_us' => 'WhatsApp us',
            'contact_call_branch' => 'Call the branch',
            'contact_fastest_reply' => 'Fastest reply',
            'contact_call_the_team' => 'Call the team',
            'contact_find_us' => 'Find us',
            'contact_get_directions' => 'Get directions',
            'contact_engen_service_station_rusape' => 'Engen Service Station, Rusape',
            'contact_connected_to_live_tms_stock' => 'Connected to live TMS stock',
            'contact_send_an_enquiry' => 'Send an enquiry',
            'contact_part' => 'Part',
            'contact_service' => 'Service',
            'contact_insurance' => 'Insurance',
            'contact_order' => 'Order',
            'contact_about' => 'About',
            'contact_your_name' => 'Your name',
            'contact_phone_whatsapp' => 'Phone / WhatsApp',
            'contact_vehicle_details' => 'Vehicle details',
            'contact_details' => 'Details',
            'contact_how_can_we_help' => 'How can we help?',
            'contact_choose_whatsapp_or_email_add_your_vehicle_or_part_details_and_we_will_check_stock_and_fitment_before_you_travel' => 'Choose WhatsApp or email, add your vehicle or part details, and we will check stock and fitment before you travel.',
            'contact_rusape' => 'Rusape',
            'contact_send_to' => 'Send to',
            'contact_send_to_contactemail' => 'Send to {contactEmail}',
            'contact_send_via_whatsapp' => 'Send via WhatsApp',
            'contact_no_account_needed_pay_on_collection' => 'No account needed · Pay on collection',
            'contact_visit_us' => 'Visit us',
            'contact_copy_address' => 'Copy address',
            'contact_call_or_whatsapp_branch_phone_for_parts_fitment_and_collection' => 'Call or WhatsApp {BRANCH_PHONE} for parts, fitment and collection.',
            'contact_email_enquiries_go_straight_to_contactemail' => 'Email enquiries go straight to {contactEmail}.',
            'contact_what_happens_next' => 'What happens next',
            'contact_we_check_vehicle_fitment_and_live_branch_stock' => 'We check vehicle fitment and live branch stock.',
            'contact_you_confirm_the_part_price_and_collection_time' => 'You confirm the part, price and collection time.',
            'contact_collect_at_engen_service_station_rusape' => 'Collect at Engen Service Station, Rusape.',
            'contact_open_directions_in_google_maps' => 'Open directions in Google Maps',
            'contact_before_you_visit' => 'Before you visit',
            'contact_confirm_fitment_before_you_travel' => 'Confirm fitment before you travel.',
            'contact_send_your_vehicle_make_model_and_part_number_so_the_team_can_confirm_fitment_and_availability_before_you_travel' => 'Send your vehicle make, model and part number so the team can confirm fitment and availability before you travel.',
            'contact_vehicle_make' => 'Vehicle make',
            'contact_model' => 'Model',
            'contact_part_number' => 'Part number',
            'contact_part_number_service_request_or_question' => 'Part number, service request or question',
            'contact_the_tms_difference' => 'The TMS difference',
            'contact_why_shop_with_tms' => 'Why shop with TMS',
            'contact_live_branch_stock' => 'Live branch stock',
            'contact_prices_and_availability_come_from_the_tms_system' => 'Prices and availability come from the TMS system.',
            'contact_collect_in_rusape' => 'Collect in Rusape',
            'contact_reserve_online_and_pick_up_at_your_branch' => 'Reserve online and pick up at your branch.',
            'contact_motor_home_business_farming_marine_and_health_cover' => 'Motor, home, business, farming, marine and health cover.',
            'contact_common_questions' => 'Common questions',
            'contact_before_you_get_in_touch' => 'Before you get in touch.',
            'contact_do_i_need_an_account_to_send_an_enquiry' => 'Do I need an account to send an enquiry?',
            'contact_no_send_your_name_phone_number_and_vehicle_or_part_details_and_the_branch_will_get_back_to_you' => 'No. Send your name, phone number and vehicle or part details and the branch will get back to you.',
            'contact_can_you_confirm_fitment_before_i_travel' => 'Can you confirm fitment before I travel?',
            'contact_yes_include_your_vehicle_make_model_year_and_part_number_so_the_team_can_check_fitment_and_availability_first' => 'Yes. Include your vehicle make, model, year and part number so the team can check fitment and availability first.',
            'contact_how_do_i_collect_my_order' => 'How do I collect my order?',
            'contact_browse_published_stock_reserve_the_part_and_collect_from_taziva_motor_spares_at_engen_service_station_rusape' => 'Browse published stock, reserve the part and collect from Taziva Motor Spares at Engen Service Station, Rusape.',
            'contact_i_would_like_a_quote_for_part' => 'I would like a quote for {part}.',
            'contact_hi_tms_i_need_help_with_a_part_or_service' => 'Hi TMS, I need help with a part or service.',
            'contact_opening_your_email_app' => 'Opening your email app',
            'contact_opening_whatsapp_with_your_enquiry' => 'Opening WhatsApp with your enquiry',
            'contact_address_copied' => 'Address copied',
            'contact_sending_your_enquiry_to_contactemail' => 'Sending your enquiry to {contactEmail}',
            'reservation_meta_title' => 'Reservation Status | Taziva Motor Spares',
            'reservation_meta_description' => 'Check the latest status of your Taziva Motor Spares stock reservation.',
            'reservation_status' => 'Reservation status',
            'reservation_your_reservation' => 'Your reservation',
            'reservation_keep_this_page_open_to_see_payment_updates_no_customer_details_are_shown_here' => 'Keep this page open to see payment updates. No customer details are shown here.',
            'reservation_loading_your_reservation' => 'Loading your reservation...',
            'reservation_not_found' => 'Reservation not found',
            'reservation_check_your_reservation_link_and_try_again' => 'Check your reservation link and try again.',
            'reservation_reservation_number' => 'Reservation number',
            'reservation_product' => 'Product',
            'reservation_amount' => 'Amount',
            'reservation_payment_status' => 'Payment status',
            'reservation_hold_expires' => 'Hold expires',
            'reservation_not_started' => 'Not started',
            'reservation_not_available' => 'Not available',
            'reservation_we_are_checking_for_payment_updates_every_10_seconds_while_this_reservation_awaits_payment' => 'We are checking for payment updates every 10 seconds while this reservation awaits payment.',
            'reservation_the_reservation_could_not_be_cancelled' => 'The reservation could not be cancelled.',
            'reservation_cancelling' => 'Cancelling...',
            'reservation_cancel_reservation' => 'Cancel reservation',
            'reservation_continue_shopping' => 'Continue shopping',
            'reservation_back_to_home' => 'Back to home',
            'notfound_meta_title' => 'Page Not Found | Taziva Motor Spares',
            'notfound_meta_description' => 'The page you requested could not be found on the Taziva Motor Spares website.',
            'notfound_404_route_not_found' => '404 / Route not found',
            'notfound_we_couldnt_find_that_page' => 'We couldn\'t find that page.',
            'notfound_the_link_may_be_out_of_date_head_back_to_the_homepage_or_browse_the_current_catalogue' => 'The link may be out of date. Head back to the homepage or browse the current catalogue.',
            'notfound_go_home' => 'Go home',
        ];

        $defaults += self::partPhotoMedia();
        $defaults += self::fallbackShowcaseMedia();

        $slideParts = ['brake pads', 'an air filter', 'an oil filter', 'spark plugs', 'a shock absorber', 'an alternator', 'a car battery', 'a brake disc', 'a fuel filter', 'a radiator'];

        for ($slide = 2; $slide <= self::HERO_SLIDE_COUNT; $slide++) {
            $defaults["home_hero_slide_{$slide}_media_id"] = null;
            $defaults["home_hero_slide_{$slide}_image_alt"] = 'Photo of '.$slideParts[$slide - 2].' sold by Taziva Motor Spares';
        }

        return $defaults;
    }

    public static function mediaKeys(): array
    {
        $keys = ['logo_media_id', 'favicon_media_id', 'home_hero_media_id', 'about_media_id', 'services_media_id', 'contact_media_id', 'insurance_media_id'];

        for ($slide = 2; $slide <= self::HERO_SLIDE_COUNT; $slide++) {
            $keys[] = "home_hero_slide_{$slide}_media_id";
        }

        $keys[] = 'home_tile_1_media_id';
        $keys[] = 'home_tile_2_media_id';
        $keys[] = 'home_tile_3_media_id';
        $keys[] = 'home_tile_4_media_id';
        $keys[] = 'home_part_fallback_media_id';
        $keys[] = 'home_image_fallback_media_id';

        foreach (self::partPhotoMedia() as $key => $value) {
            if (str_ends_with($key, '_media_id')) {
                $keys[] = $key;
            }
        }

        foreach (self::fallbackShowcaseMedia() as $key => $value) {
            if (str_ends_with($key, '_media_id')) {
                $keys[] = $key;
            }
        }

        return $keys;
    }

    public static function imageAltKeys(): array
    {
        $keys = ['logo_alt', 'home_hero_image_alt', 'about_image_alt', 'services_image_alt', 'contact_image_alt', 'insurance_image_alt'];

        for ($slide = 2; $slide <= self::HERO_SLIDE_COUNT; $slide++) {
            $keys[] = "home_hero_slide_{$slide}_image_alt";
        }

        $keys[] = 'home_tile_1_alt';
        $keys[] = 'home_tile_2_alt';
        $keys[] = 'home_tile_3_alt';
        $keys[] = 'home_tile_4_alt';
        $keys[] = 'home_part_fallback_alt';
        $keys[] = 'home_image_fallback_alt';

        foreach (self::partPhotoMedia() as $key => $value) {
            if (str_ends_with($key, '_alt')) {
                $keys[] = $key;
            }
        }

        foreach (self::fallbackShowcaseMedia() as $key => $value) {
            if (str_ends_with($key, '_alt')) {
                $keys[] = $key;
            }
        }

        return $keys;
    }

    public static function partPhotoMedia(): array
    {
        $parts = [
            'brake disc' => '/images/ai_images/brake-disc.jpg',
            'alternator' => '/images/ai_images/alternator.jpg',
            'spark plug' => '/images/ai_images/spark-plug.jpg',
            'brake pad set' => '/images/ai_images/brake-pad-set.jpg',
            'brake caliper' => '/images/ai_images/brake-caliper.jpg',
            'brake fluid' => '/images/ai_images/brake-fluid.jpg',
            'coolant' => '/images/ai_images/coolant.jpg',
            'thermostat' => '/images/ai_images/thermostat.jpg',
            'radiator fan' => '/images/ai_images/radiator-fan.jpg',
            'water pump' => '/images/ai_images/water-pump.jpg',
            'car battery' => '/images/ai_images/car-battery.jpg',
            'battery terminal set' => '/images/ai_images/battery-terminal-set.jpg',
            'starter motor' => '/images/ai_images/starter-motor.jpg',
            'fuel pump' => '/images/ai_images/fuel-pump.jpg',
            'stabiliser link' => '/images/ai_images/stabiliser-link.jpg',
            'shock absorber' => '/images/ai_images/shock-absorber.jpg',
            'ball joint' => '/images/ai_images/ball-joint.jpg',
            'control arm bush' => '/images/ai_images/control-arm-bush.jpg',
            'air filter' => '/images/ai_images/air-filter.jpg',
            'fuel filter' => '/images/ai_images/fuel-filter.jpg',
            'turbocharger' => '/images/ai_images/turbocharger.jpg',
            'engine oil' => '/images/ai_images/engine-oil.jpg',
            'oil filter' => '/images/ai_images/oil-filter.jpg',
        ];

        $map = [];

        foreach ($parts as $part => $url) {
            $slug = strtolower(preg_replace('/[^a-z0-9]+/', '_', $part));
            $map["home_part_photo_{$slug}_media_id"] = $url;
            $map["home_part_photo_{$slug}_alt"] = 'Photo of '.$part;
        }

        return $map;
    }

    public static function fallbackShowcaseMedia(): array
    {
        $entries = [
            7 => '/images/products/brake-pad-set.webp',
            8 => '/images/products/spark-plugs-4-pack.webp',
            9 => '/images/products/shock-absorber.webp',
            10 => '/images/products/oil-filter.webp',
            11 => '/images/products/air-filter.webp',
        ];

        $map = [];

        foreach ($entries as $slide => $url) {
            $map["home_fallback_showcase_{$slide}_media_id"] = $url;
            $map["home_fallback_showcase_{$slide}_alt"] = 'Showcase photo '.$slide;
        }

        return $map;
    }

    public static function imageAltKey(string $mediaKey): string
    {
        if (str_starts_with($mediaKey, 'home_hero_slide_') && str_ends_with($mediaKey, '_media_id')) {
            return str_replace('_media_id', '_image_alt', $mediaKey);
        }

        if (str_starts_with($mediaKey, 'home_part_photo_') || str_starts_with($mediaKey, 'home_fallback_showcase_')) {
            return str_replace('_media_id', '_alt', $mediaKey);
        }

        return match ($mediaKey) {
            'favicon_media_id', 'logo_media_id' => 'logo_alt',
            'home_hero_media_id' => 'home_hero_image_alt',
            'about_media_id' => 'about_image_alt',
            'services_media_id' => 'services_image_alt',
            'contact_media_id' => 'contact_image_alt',
            'insurance_media_id' => 'insurance_image_alt',
            'home_tile_1_media_id' => 'home_tile_1_alt',
            'home_tile_2_media_id' => 'home_tile_2_alt',
            'home_tile_3_media_id' => 'home_tile_3_alt',
            'home_tile_4_media_id' => 'home_tile_4_alt',
            'home_part_fallback_media_id' => 'home_part_fallback_alt',
            'home_image_fallback_media_id' => 'home_image_fallback_alt',
            default => 'logo_alt',
        };
    }

    public static function imageDefaults(): array
    {
        $defaults = self::defaults();
        $images = [
            'logo_media_id' => ['url' => '/tms_logo_transparent.png', 'alt' => (string) $defaults['logo_alt']],
            'favicon_media_id' => ['url' => '/tms_logo_transparent.png', 'alt' => (string) $defaults['logo_alt']],
            'about_media_id' => ['url' => '/images/site/about.jpg', 'alt' => (string) $defaults['about_image_alt']],
            'services_media_id' => ['url' => '/images/site/services.jpg', 'alt' => (string) $defaults['services_image_alt']],
            'contact_media_id' => ['url' => '/images/site/contact.jpg', 'alt' => (string) $defaults['contact_image_alt']],
            'insurance_media_id' => ['url' => '/images/site/insurance-cover.jpg', 'alt' => (string) $defaults['insurance_image_alt']],
        ];

        for ($slide = 1; $slide <= self::HERO_SLIDE_COUNT; $slide++) {
            $mediaKey = $slide === 1 ? 'home_hero_media_id' : "home_hero_slide_{$slide}_media_id";
            $altKey = $slide === 1 ? 'home_hero_image_alt' : "home_hero_slide_{$slide}_image_alt";
            $images[$mediaKey] = [
                'url' => sprintf('/images/site/hero-slide-%02d.jpg', $slide),
                'alt' => (string) $defaults[$altKey],
            ];
        }

        $images['home_tile_1_media_id'] = ['url' => '/images/ai_images/car-care-kit.jpg', 'alt' => 'Taziva Motor Spares tile 1'];
        $images['home_tile_2_media_id'] = ['url' => '/images/ai_images/ac-compressor.jpg', 'alt' => 'Taziva Motor Spares tile 2'];
        $images['home_tile_3_media_id'] = ['url' => '/images/ai_images/car-battery.jpg', 'alt' => 'Taziva Motor Spares tile 3'];
        $images['home_tile_4_media_id'] = ['url' => '/images/ai_images/bonnet.jpg', 'alt' => 'Taziva Motor Spares tile 4'];
        $images['home_part_fallback_media_id'] = ['url' => '/images/ai_images/brake-pad-set.jpg', 'alt' => 'Brake pad set fallback'];
        $images['home_image_fallback_media_id'] = ['url' => '/images/site/shop-interior.jpg', 'alt' => 'Shop interior fallback'];

        foreach (self::partPhotoMedia() as $key => $value) {
            if (str_ends_with($key, '_media_id')) {
                $images[$key] = ['url' => $value, 'alt' => (string) $defaults[self::imageAltKey($key)]];
            }
        }

        foreach (self::fallbackShowcaseMedia() as $key => $value) {
            if (str_ends_with($key, '_media_id')) {
                $images[$key] = ['url' => $value, 'alt' => (string) $defaults[self::imageAltKey($key)]];
            }
        }

        return $images;
    }

    public function draftContent(): array
    {
        return array_replace(self::defaults(), $this->content ?? []);
    }

    public function publicContent(): array
    {
        return array_replace(self::defaults(), $this->published_content ?? []);
    }
}
