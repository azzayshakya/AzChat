export function getProfileImage(contact) {
  if (contact.id === "b3c5ec70-ec6b-4895-8c1a-d137a60ecc9d") {
    return "/femaleProfilePic3.jpg"; //user04
  }
  if (contact.id === "653c1ea1-acb8-46b3-918e-8416c8936584") {
    return "/default_female_profile_pic.jpg"; //eram
  }
  if (contact.id === "3f761a1d-112d-404f-be08-2351c1e08596") {
    return "/profiles/profile-5.jpg"; //deepak
  }
  if (contact.id === "71057af1-9259-42be-b8fb-01272fc32c81") {
    return "/maleProfilePic5.png"; //lelouch
  }
  if (contact.id === "697cebb8-16be-4978-8350-6b7afb186e9c") {
    return "/profiles/profile-1.png"; //sujay
  }
  if (contact.id === "1d4a0346-02be-49c2-8974-23e5954ba7d6") {
    return "/maleProfilePic4.jpg"; //umang21
  }
  if (contact.id === "72d31378-5dc9-4e33-a288-693f575d9e93") {
    return "/profiles/profile-2.jpg"; //krishan
  }
  if (contact.id === "d119587d-8d0e-4eeb-b4bf-625595760886") {
    return "/profiles/profile-4.jpg"; //gaurav
  }

  if (contact.role === "admin") {
    return "/profiles/profile-3.jpg";
  }

  return "/default_male_profile_pic.jpg";
}
